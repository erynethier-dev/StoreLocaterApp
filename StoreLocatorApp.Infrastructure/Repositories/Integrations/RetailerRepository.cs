using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Configuration;
using Serilog;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Common.Models;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces.Integrations;
using StoreLocatorApp.Infrastructure.Data;
using System.Data;

namespace StoreLocatorApp.Infrastructure.Repositories.Integrations
{
    public class RetailerRepository : IRetailerRepository
    {
        public readonly SLContext _context;
        public readonly IConfiguration _configuration;
        public RetailerRepository(SLContext context, IConfiguration configuration)
        {
            _context = context;
            _configuration = configuration;
        }
        public async Task<List<RetailerMaster>> GetAllRetailersAsync()
        {
            return await _context.RetailerMasters.OrderBy(x => x.Name).AsNoTracking().ToListAsync();
        }

        public async Task<RetailerMaster?> GetRetailerDetailsAsync(string retailerName)
        {
            return await _context.RetailerMasters.Where(x => x.Name.ToLower() == retailerName.ToLower()).AsNoTracking().FirstOrDefaultAsync();
        }

        public async Task<RetailerMaster?> GetRetailerDetailsAsync(int retailerMasterId)
        {
            return await _context.RetailerMasters.Where(x => x.RetailerMasterId == retailerMasterId).AsNoTracking().FirstOrDefaultAsync();
        }

        public async Task<RetailerMaster> CreateReatilerAsync(RetailerMaster retailer)
        {
            await _context.RetailerMasters.AddAsync(retailer);
            await _context.SaveChangesAsync();
            return retailer;
        }

        public async Task<RetailerMaster> UpdateReatilerAsync(RetailerMaster retailer)
        {
            var existingRetailer = await _context.RetailerMasters.Where(x => x.RetailerMasterId == retailer.RetailerMasterId).FirstAsync();

            existingRetailer.Name = retailer.Name;
            existingRetailer.Logo = retailer.Logo;

            await _context.SaveChangesAsync();
            return existingRetailer;
        }

        public async Task<(int insertedCount, string errorMessage)> ReplaceRetailerLocationsAsync(int retailerMasterId, Dictionary<int, RetailerLocation> locations, List<(int TempId, OperationHour Hour)> hours)
        {
            string errorMessage = string.Empty;
            int totalInserted = 0;

            // Group hours by TempId once, for fast per-batch lookup
            var hoursByTemp = hours
              .GroupBy(h => h.TempId)
              .ToDictionary(
                g => g.Key,
                g => g.Select(x => x.Hour).ToList()
              );

            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                // 1. Delete existing locations
                int oldLocations = await _context.RetailerLocations
                    .Where(l => l.RetailerMasterId == retailerMasterId)
                    .ExecuteDeleteAsync();

                // Step 2: Setup
                int batchSize = _configuration.GetValue<int>("ImportLocationSettings:BatchSize");
                int totalBatches = (int)Math.Ceiling((double)locations.Count / batchSize);
                string tempTable = "#TempRetailerLocations";

                using var conn = (SqlConnection)_context.Database.GetDbConnection();
                if (conn.State != ConnectionState.Open)
                    await conn.OpenAsync();

                // Step 3: Create temp table ONCE
                string createTempSql = $"""
                    IF OBJECT_ID('tempdb..{tempTable}') IS NOT NULL DROP TABLE {tempTable};
                    CREATE TABLE {tempTable} (
                        TempId INT,
                        RetailerMasterId INT,
                        LocationName NVARCHAR(MAX),
                        Address1 NVARCHAR(MAX),
                        City NVARCHAR(MAX),
                        State NVARCHAR(MAX),
                        Zipcode NVARCHAR(MAX),
                        PhoneNumber NVARCHAR(MAX),
                        GMapDirection NVARCHAR(MAX),
                        StoreUrl NVARCHAR(MAX),
                        FirstUpdated DATETIME2,
                        LastUpdated DATETIME2,
                        Latitude NVARCHAR(MAX),
                        Longitude NVARCHAR(MAX)
                    );
                    """;

                using (var createCmd = new SqlCommand(createTempSql, conn, (SqlTransaction)transaction.GetDbTransaction()))
                {
                    await createCmd.ExecuteNonQueryAsync();
                }

                // Prepare reusable DataTable
                DataTable locationsTable = new DataTable();
                locationsTable.Columns.Add("TempId", typeof(int));
                locationsTable.Columns.Add("RetailerMasterId", typeof(int));
                locationsTable.Columns.Add("LocationName", typeof(string));
                locationsTable.Columns.Add("Address1", typeof(string));
                locationsTable.Columns.Add("City", typeof(string));
                locationsTable.Columns.Add("State", typeof(string));
                locationsTable.Columns.Add("Zipcode", typeof(string));
                locationsTable.Columns.Add("PhoneNumber", typeof(string));
                locationsTable.Columns.Add("GMapDirection", typeof(string));
                locationsTable.Columns.Add("StoreUrl", typeof(string));
                locationsTable.Columns.Add("FirstUpdated", typeof(DateTime));
                locationsTable.Columns.Add("LastUpdated", typeof(DateTime));
                locationsTable.Columns.Add("Latitude", typeof(string));
                locationsTable.Columns.Add("Longitude", typeof(string));

                DataTable hoursTable = new DataTable();
                hoursTable.Columns.Add("RetailerLocationId", typeof(int));
                hoursTable.Columns.Add("DayOfWeek", typeof(string));
                hoursTable.Columns.Add("From", typeof(string));
                hoursTable.Columns.Add("To", typeof(string));
                hoursTable.Columns.Add("Visible", typeof(bool));

                //  Batch‐by‐batch import
                var locationList = locations.ToList(); // List<(int TempId, RetailerLocation)>
                for (int batch = 0; batch < totalBatches; batch++)
                {
                    errorMessage = $"Error inserting batch {batch + 1}/{totalBatches} (rows {batch * batchSize + 1} - {(batch + 1) * batchSize})";

                    // Prepare batch
                    var slice = locationList
              .Skip(batch * batchSize)
              .Take(batchSize)
              .ToList();

                    // Fill locationsTable
                    locationsTable.Clear();
                    foreach (var (tempId, loc) in slice)
                    {
                        locationsTable.Rows.Add(
                            tempId,
                            retailerMasterId,
                            loc.LocationName,
                            loc.Address1,
                            loc.City,
                            loc.State,
                            loc.Zipcode,
                            loc.PhoneNumber,
                            loc.GMapDirection,
                            loc.StoreUrl,
                            loc.FirstUpdated,
                            loc.LastUpdated,
                            loc.Latitude,
                            loc.Longitude
                        );
                    }

                    // Bulk‐copy into temp table WITH table lock
                    using (var bulkCopy = new SqlBulkCopy(conn, SqlBulkCopyOptions.Default | SqlBulkCopyOptions.TableLock, (SqlTransaction)transaction.GetDbTransaction()))
                    {
                        bulkCopy.DestinationTableName = tempTable;
                        await bulkCopy.WriteToServerAsync(locationsTable);
                    }

                    // Merge into real table and capture mapping TempId -> new Id
                    var mapping = new Dictionary<int, int>();
                    var insertSql = $"""
                        DECLARE @Mapping TABLE (NewId INT, TempId INT);

                        MERGE INTO RetailerLocations AS Target
                        USING (
                            SELECT
                                RetailerMasterId, LocationName, Address1, City, State, Zipcode,
                                PhoneNumber, GMapDirection, StoreUrl, FirstUpdated, LastUpdated,
                                TempId, Latitude, Longitude
                            FROM {tempTable}
                        ) AS Source
                        ON 1 = 0 -- Force INSERT
                        WHEN NOT MATCHED THEN
                            INSERT (
                                RetailerMasterId, LocationName, Address1, City, State, Zipcode,
                                PhoneNumber, GMapDirection, StoreUrl, FirstUpdated, LastUpdated, Latitude, Longitude
                            )
                            VALUES (
                                Source.RetailerMasterId, Source.LocationName, Source.Address1,
                                Source.City, Source.State, Source.Zipcode, Source.PhoneNumber,
                                Source.GMapDirection, Source.StoreUrl, Source.FirstUpdated, Source.LastUpdated, Source.Latitude, Source.Longitude
                            )
                        OUTPUT INSERTED.RetailerLocationId, Source.TempId INTO @Mapping (NewId, TempId);

                        SELECT * FROM @Mapping;
                        """;

                    using (var insertCmd = new SqlCommand(insertSql, conn, (SqlTransaction)transaction.GetDbTransaction()))
                    {
                        insertCmd.CommandTimeout = 300;
                        using (var reader = await insertCmd.ExecuteReaderAsync())
                        {
                            while (await reader.ReadAsync())
                            {
                                mapping[reader.GetInt32(1)] = reader.GetInt32(0);  // TempId - RetailerLocationId
                            }
                        }
                    }

                    // Fill hoursTable using our pre‐grouped lookup
                    hoursTable.Clear();
                    foreach (var kv in mapping)
                    {
                        int tempId = kv.Key, realId = kv.Value;
                        if (!hoursByTemp.TryGetValue(tempId, out var hrsForThis))
                            continue;

                        foreach (var h in hrsForThis)
                        {
                            hoursTable.Rows.Add(
                                realId,
                                h.DayOfWeek,
                                h.From,
                                h.To,
                                h.Visible
                            );
                        }
                    }

                    //Bulk‐copy into OperationHours WITH table lock
                    using (var bulkHours = new SqlBulkCopy(conn, SqlBulkCopyOptions.Default | SqlBulkCopyOptions.TableLock, (SqlTransaction)transaction.GetDbTransaction()))
                    {
                        bulkHours.DestinationTableName = "OperationHours";
                        bulkHours.ColumnMappings.Clear();
                        bulkHours.ColumnMappings.Add("RetailerLocationId", "RetailerLocationId");
                        bulkHours.ColumnMappings.Add("DayOfWeek", "DayOfWeek");
                        bulkHours.ColumnMappings.Add("From", "From");
                        bulkHours.ColumnMappings.Add("To", "To");
                        bulkHours.ColumnMappings.Add("Visible", "Visible");
                        await bulkHours.WriteToServerAsync(hoursTable);
                    }

                    // Truncate temp table for reuse
                    var truncateSql = $"TRUNCATE TABLE {tempTable};";
                    using var truncateCmd = new SqlCommand(truncateSql, conn, (SqlTransaction)transaction.GetDbTransaction());
                    await truncateCmd.ExecuteNonQueryAsync();

                    totalInserted += slice.Count;
                    errorMessage = string.Empty;
                }
                await transaction.CommitAsync();
            }
            catch (Exception ex)
            {
                Log.Error(ex, $"Unexpected error during RetailerLocation CSV import, retailerMasterId: {retailerMasterId}");
                await transaction.RollbackAsync();
                totalInserted = 0;
                errorMessage += ", Error: " + ex.Message;
            }
            return (totalInserted, errorMessage);
        }

        public async Task<List<RetailerLocationResponse>> GetRetailerLocationsAsync(int shopId)
        {
            MapDesigner? mapDesigner = await _context.MapDesigners
                    .AsNoTracking()
                    .FirstOrDefaultAsync(x => x.ShopId == shopId);

            string? markerCustom = mapDesigner?.MarkerCustom;
            string? markerPreset = mapDesigner?.MarkerPreset;
            string? markerWidth = mapDesigner?.MarkerWidth ?? string.Empty;
            string? markerHeight = mapDesigner?.MarkerHeight ?? string.Empty;
            string? markerColor = mapDesigner?.MarkerColor ?? string.Empty;

            var q =
            from rl in _context.RetailerLocations.AsNoTracking()
            join rm in _context.RetailerMasters.AsNoTracking()
                on rl.RetailerMasterId equals rm.RetailerMasterId
            join r in _context.Retailers.AsNoTracking().Where(x => x.ShopId == shopId)
                on rm.RetailerMasterId equals r.RetailerMasterId into rgrp
            from rrow in rgrp.DefaultIfEmpty()
            select new RetailerLocationResponse
            {
                Id = rl.RetailerLocationId.ToString(),
                RetailerName = rm.Name,
                Location = rl.LocationName,
                Address = new AddressDTO
                {
                    Address1 = rl.Address1,
                    Address2 = null,
                    City = rl.City,
                    State = rl.State,
                    Zipcode = rl.Zipcode
                },
                Phone = rl.PhoneNumber,
                Website = rl.StoreUrl,
                Hrs = rl.Hrs.Select(h => new OperationHourDTO
                {
                    DayOfWeek = h.DayOfWeek,
                    From = h.From,
                    To = h.To,
                    Visible = h.Visible
                }).ToList(),
                Logo = string.IsNullOrWhiteSpace(rm.Logo) ? string.Empty : $"{_configuration.GetValue<string>("APIDomain")}{rm.Logo}",
                Marker = new MarkerDTO
                {
                    Custom = markerCustom,
                    Preset = markerPreset,
                    Width = markerWidth,
                    Height = markerHeight,
                    Color = markerColor
                },
                Tags = new(),
                Visible = true,
                Source = Constants.RETAILER,
                Added = rl.FirstUpdated,
                Updated = rl.LastUpdated,
                Latitude = rl.Latitude,
                Longitude = rl.Longitude,
                Directions = rl.GMapDirection,
                CustomPopupMessage = rrow != null ? rrow.CustomPopupMessage : string.Empty
            };

            return await q.ToListAsync();
        }

        public async Task<List<RetailerLocationResponse>> GetRetailerLocationsByStateAsync(int shopId)
        {
            MapDesigner? mapDesigner = await _context.MapDesigners
                    .AsNoTracking()
                    .FirstOrDefaultAsync(x => x.ShopId == shopId);

            string? markerCustom = mapDesigner?.MarkerCustom;
            string? markerPreset = mapDesigner?.MarkerPreset;
            string? markerWidth = mapDesigner?.MarkerWidth ?? string.Empty;
            string? markerHeight = mapDesigner?.MarkerHeight ?? string.Empty;
            string? markerColor = mapDesigner?.MarkerColor ?? string.Empty;

            var q =
               from map in _context.RetailerStateMappings.AsNoTracking()
               where map.ShopId == shopId
               join rm in _context.RetailerMasters.AsNoTracking()
                   on map.RetailerMasterId equals rm.RetailerMasterId
               join rl in _context.RetailerLocations.AsNoTracking()
                   on rm.RetailerMasterId equals rl.RetailerMasterId
               // Only include locations whose state is in the mapping rows for this shop
               where rl.State == map.State
               join r in _context.Retailers.AsNoTracking().Where(x => x.ShopId == shopId)
                   on rm.RetailerMasterId equals r.RetailerMasterId into rgrp
               from rrow in rgrp.DefaultIfEmpty()
               select new RetailerLocationResponse
               {
                   Id = rl.RetailerLocationId.ToString(),
                   RetailerName = rm.Name,
                   Location = rl.LocationName,
                   Address = new AddressDTO
                   {
                       Address1 = rl.Address1,
                       Address2 = null,
                       City = rl.City,
                       State = rl.State,
                       Zipcode = rl.Zipcode
                   },
                   Phone = rl.PhoneNumber,
                   Website = rl.StoreUrl,
                   Hrs = rl.Hrs.Select(h => new OperationHourDTO
                   {
                       DayOfWeek = h.DayOfWeek,
                       From = h.From,
                       To = h.To,
                       Visible = h.Visible
                   }).ToList(),
                   Logo = string.IsNullOrWhiteSpace(rm.Logo) ? string.Empty : $"{_configuration.GetValue<string>("APIDomain")}{rm.Logo}",
                   Marker = new MarkerDTO
                   {
                       Custom = markerCustom,
                       Preset = markerPreset,
                       Width = markerWidth,
                       Height = markerHeight,
                       Color = markerColor
                   },
                   Tags = new(),
                   Visible = true,
                   Source = Constants.RETAILER,
                   Added = rl.FirstUpdated,
                   Updated = rl.LastUpdated,
                   Latitude = rl.Latitude,
                   Longitude = rl.Longitude,
                   Directions = rl.GMapDirection,
                   CustomPopupMessage = rrow != null ? rrow.CustomPopupMessage : null
               };

            return await q.ToListAsync();
        }

        public async Task<List<int>> GetRetailerShopMappingsAsync(int shopId)
        {
            return await _context.Retailers
                    .Where(r => r.ShopId == shopId)
                    .AsNoTracking()
                    .Select(r => r.RetailerMasterId)
                    .ToListAsync();
        }

        public async Task UpdateRetailerShopMappingsAsync(List<int> requestedRetailerIds, int shopId)
        {
            // Get only valid RetailerMasterIds from DB
            List<int> validRetailerIds = await _context.RetailerMasters
                    .Where(rm => requestedRetailerIds.Contains(rm.RetailerMasterId))
                    .Select(rm => rm.RetailerMasterId)
                    .ToListAsync();

            if (requestedRetailerIds.Any() && !validRetailerIds.Any())
                return;

            HashSet<int> validSet = validRetailerIds.ToHashSet();

            List<int> existingIds = await _context.Retailers
                .Where(r => r.ShopId == shopId)
                .Select(r => r.RetailerMasterId)
                .ToListAsync();

            HashSet<int> existingSet = existingIds.ToHashSet();

            // Determine mappings to add and remove
            var toAdd = validSet.Except(existingSet).ToList();
            var toRemove = existingSet.Except(validSet).ToList();

            if (!toAdd.Any() && !toRemove.Any())
                return;

            await using var tx = await _context.Database.BeginTransactionAsync();
            try
            {
                if (toRemove.Any())
                {
                    // Delete dependent state mappings first
                    await _context.RetailerStateMappings
                    .Where(rsm => rsm.ShopId == shopId && toRemove.Contains(rsm.RetailerMasterId))
                    .ExecuteDeleteAsync();

                    // Delete mappings
                    await _context.Retailers
                        .Where(r => r.ShopId == shopId && toRemove.Contains(r.RetailerMasterId))
                        .ExecuteDeleteAsync();
                }

                if (toAdd.Any())
                {
                    var newEntities = toAdd.Select(id => new Retailer
                    {
                        ShopId = shopId,
                        RetailerMasterId = id
                    });

                    await _context.Retailers.AddRangeAsync(newEntities);
                }

                await _context.SaveChangesAsync();
                await tx.CommitAsync();
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        public async Task<Retailer?> GetRetailerShopMappingsAsync(int shopId, int retailerMasterId)
        {
            return await _context.Retailers
                .Where(r => r.ShopId == shopId && r.RetailerMasterId == retailerMasterId)
                .AsNoTracking()
                .FirstOrDefaultAsync();
        }

        public async Task<List<RetailerStateMapping>> GetRetailerStateMappingsAsync(int shopId, int retailerMasterId)
        {
            return await _context.RetailerStateMappings
              .Where(r => r.ShopId == shopId && r.RetailerMasterId == retailerMasterId)
              .AsNoTracking()
              .ToListAsync();
        }

        public async Task UpdateExistingRetaileSettingsAsync(int shopId, int retailerMasterId, List<string>? states, List<string>? tags, string? customPopupMessage)
        {
            var incomingStateSet = new HashSet<string>(
                 (states ?? Enumerable.Empty<string>())
                     .Where(s => !string.IsNullOrWhiteSpace(s))
                     .Select(s => s.Trim()),
                 StringComparer.OrdinalIgnoreCase);

            Retailer? retailer = await _context.Retailers
                .FirstOrDefaultAsync(r => r.ShopId == shopId && r.RetailerMasterId == retailerMasterId);

            if (retailer is null)
                return;

            retailer.CustomPopupMessage = customPopupMessage;
            retailer.Tags = tags ?? new List<string>();


            List<string> existingStates = await _context.RetailerStateMappings
                  .Where(s => s.ShopId == shopId && s.RetailerMasterId == retailerMasterId)
                  .Select(s => s.State)
                  .ToListAsync();

            HashSet<string> existingSet = new HashSet<string>(existingStates, StringComparer.OrdinalIgnoreCase);

            //HashSet<string> existingStateSet = new HashSet<string>(existingStates.Select(s => s.State), StringComparer.OrdinalIgnoreCase);

            // To add: in incoming but not in existing

            List<RetailerStateMapping> toAdd = incomingStateSet
                .Where(s => !existingSet.Contains(s))
                .Select(state => new RetailerStateMapping
                {
                    ShopId = shopId,
                    RetailerMasterId = retailerMasterId,
                    State = state
                })
                .ToList();

            if (toAdd.Any())
                await _context.RetailerStateMappings.AddRangeAsync(toAdd);

            // To remove: in existing but not in incoming
            await _context.RetailerStateMappings
                .Where(s => s.ShopId == shopId
                         && s.RetailerMasterId == retailerMasterId
                         && !incomingStateSet.Contains(s.State))
                .ExecuteDeleteAsync();

            await _context.SaveChangesAsync();
        }
    }
}
