using CsvHelper;
using Microsoft.AspNetCore.Http;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Application.Helper;
using System.Globalization;
using Serilog;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;
using Microsoft.Extensions.Configuration;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Common.Models;

namespace StoreLocatorApp.Application.Services
{
    public class LocationImportService : ILocationImportService
    {
        private readonly IShopContext _shopContext;
        private readonly ILocationRepository _locationRepository;
        private readonly IConfiguration _configuration;

        public LocationImportService(IShopContext shopContext, ILocationRepository locationRepository, IConfiguration configuration)
        {
            _shopContext = shopContext;
            _locationRepository = locationRepository;
            _configuration = configuration;
        }

        public async Task<LocationImportResult> ImportLocationsAsync(IFormFile file)
        {
            var result = new LocationImportResult();

            try
            {
                using var stream = new StreamReader(file.OpenReadStream());
                using var csv = new CsvReader(stream, CultureInfo.InvariantCulture);

                csv.Read();
                csv.ReadHeader();

                int rowNumber = 1;
                var validLocations = new List<LocationImportRequest>();

                while (csv.Read())
                {
                    rowNumber++;

                    if (IsEmptyRow(csv))
                    {
                        continue;
                    }

                    try
                    {
                        var location = new LocationImportRequest
                        {
                            Source = Constants.MANUAL,
                            Location = csv.GetField<string>("LocationName")!,
                            Address = new AddressDTO
                            {
                                Address1 = csv.GetField<string>("Address1")!,
                                Address2 = csv.GetField<string>("Address2")!,
                                City = csv.GetField<string>("City")!,
                                State = csv.GetField<string>("State")!,
                                Zipcode = csv.GetField<string>("Zipcode")!
                            },
                            Phone = csv.GetField<string>("PhoneNumber"),
                            Website = csv.GetField<string>("Website"),
                            Visible = true,
                            Added = DateTime.UtcNow,
                            Updated = DateTime.UtcNow,
                        };

                        location.Hrs = ParseOperationHours(csv);

                        // Validate row
                        var validationErrors = ValidateLocation(location);
                        if (validationErrors.Any())
                        {
                            result.Errors.Add(new LocationImportError
                            {
                                RowNumber = rowNumber,
                                LocationName = location.Location,
                                Error = string.Join("; ", validationErrors)
                            });
                        }
                        else
                        {
                            validLocations.Add(location);
                        }
                    }
                    catch (Exception ex)
                    {
                        result.Errors.Add(new LocationImportError
                        {
                            RowNumber = rowNumber,
                            LocationName = csv.GetField<string>("LocationName") ?? "(unknown)",
                            Error = $"Exception: {ex.Message}"
                        });
                    }
                }
                // Insert location in batches
                if (validLocations.Any())
                {
                    var batchSize = _configuration.GetValue<int>("ImportLocationSettings:BatchSize");
                    var totalBatches = (int)Math.Ceiling((double)validLocations.Count / batchSize);
                    var shopId = _shopContext.GetShopId();

                    for (int i = 0; i < totalBatches; i++)
                    {
                        var batch = validLocations
                            .Skip(i * batchSize)
                            .Take(batchSize)
                            .Select(dto => MapToLocationEntity(dto, shopId))
                            .ToList();

                        try
                        {
                            var createdCount = await _locationRepository.CreateLocationsBulkAsync(batch);
                            result.SuccessCount += createdCount;
                        }
                        catch (Exception ex)
                        {
                            string ErrorMessage = $"Error inserting batch {i + 1}/{totalBatches} (rows {i * batchSize + 1} - {(i + 1) * batchSize})";
                            Log.Error(ex, ErrorMessage + ($" ShopId: {shopId}"));

                            result.Errors.Add(new LocationImportError
                            {
                                RowNumber = 0,
                                LocationName = string.Empty,
                                Error = ErrorMessage + $" Error: {ex.Message}"
                            });
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, "Unexpected error during CSV import.");
                result.Errors.Add(new LocationImportError
                {
                    RowNumber = 0,
                    LocationName = "",
                    Error = $"Exception: {ex.Message}"
                });
            }

            return result;
        }

        private bool IsEmptyRow(CsvReader csv)
        {
            return string.IsNullOrWhiteSpace(csv.GetField<string>("LocationName"))
                && string.IsNullOrWhiteSpace(csv.GetField<string>("Address1"))
                && string.IsNullOrWhiteSpace(csv.GetField<string>("Address2"))
                && string.IsNullOrWhiteSpace(csv.GetField<string>("City"))
                && string.IsNullOrWhiteSpace(csv.GetField<string>("State"))
                && string.IsNullOrWhiteSpace(csv.GetField<string>("Zipcode"))
                && string.IsNullOrWhiteSpace(csv.GetField<string>("PhoneNumber"))
                && string.IsNullOrWhiteSpace(csv.GetField<string>("Website"));
        }

        private Location MapToLocationEntity(LocationImportRequest dto, int shopId)
        {
            var location = new Location
            {
                LocationName = dto.Location,
                Address = new Address
                {
                    Address1 = dto.Address.Address1,
                    Address2 = dto.Address.Address2,
                    City = dto.Address.City,
                    State = dto.Address.State,
                    Zipcode = dto.Address.Zipcode
                },
                Source = dto.Source,
                ShopId = shopId
            };
            location.PhoneNumber = dto.Phone;
            location.Website = dto.Website;
            location.Hrs = dto.Hrs.Select(h => new OperationHour
            {
                DayOfWeek = h.DayOfWeek,
                From = h.From,
                To = h.To,
                Visible = h.Visible
            }).ToList();
            location.Visible = dto.Visible;
            location.FirstUpdated = dto.Added ?? DateTime.UtcNow;
            location.LastUpdated = DateTime.UtcNow;

            return location;
        }

        private List<OperationHourDTO> ParseOperationHours(CsvReader csv)
        {
            string[] daysOfWeek = { "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday" };
            var hrs = new List<OperationHourDTO>();

            foreach (var day in daysOfWeek)
            {
                var field = csv.GetField<string>($"{day}_Hours");

                if (string.IsNullOrEmpty(field) || field.ToLower() == "closed")
                {
                    hrs.Add(new OperationHourDTO { DayOfWeek = day, From = null, To = null, Visible = false });
                }
                else
                {
                    var timeParts = field.Split('-');
                    if (timeParts.Length == 2)
                    {
                        hrs.Add(new OperationHourDTO
                        {
                            DayOfWeek = day,
                            From = TimeHelper.ConvertTo24HourFormat(timeParts[0].Trim()),
                            To = TimeHelper.ConvertTo24HourFormat(timeParts[1].Trim()),
                            Visible = true
                        });
                    }
                    else
                    {
                        hrs.Add(new OperationHourDTO { DayOfWeek = day, Visible = false });
                    }
                }
            }

            return hrs;
        }

        private List<string> ValidateLocation(LocationImportRequest location)
        {
            var errors = new List<string>();

            if (string.IsNullOrWhiteSpace(location.Location))
                errors.Add("Location Name is required.");

            if (string.IsNullOrWhiteSpace(location.Address?.Address1))
                errors.Add("Address1 is required.");

            if (string.IsNullOrWhiteSpace(location.Address?.City))
                errors.Add("City is required.");

            if (string.IsNullOrWhiteSpace(location.Address?.State))
                errors.Add("State is required.");

            if (string.IsNullOrWhiteSpace(location.Address?.Zipcode))
                errors.Add("Zipcode is required.");
            
            return errors;
        }
    }
}
