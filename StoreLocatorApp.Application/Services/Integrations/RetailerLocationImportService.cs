using CsvHelper;
using Microsoft.AspNetCore.Http;
using Serilog;
using SQLitePCL;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Helper;
using StoreLocatorApp.Application.Interfaces.Integrations;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces.Integrations;
using System.Globalization;
using System.Text.RegularExpressions;

namespace StoreLocatorApp.Application.Services.Integrations
{
    public class RetailerLocationImportService : IRetailerLocationImportService
    {
        private readonly IRetailerRepository _retailerRepository;

        // Full day names
        private static readonly string[] DaysOfWeek = {
            "Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"
        };

        // Map 3-letter lowercase -> index in DaysOfWeek
        private static readonly Dictionary<string, int> AbbrevToIndex =
            new(StringComparer.OrdinalIgnoreCase)
            {
                ["sun"] = 0,
                ["mon"] = 1,
                ["tue"] = 2,
                ["wed"] = 3,
                ["thu"] = 4,
                ["fri"] = 5,
                ["sat"] = 6
            };

        // Matches "Mon-Fri: 6:00am - 9:00pm" or "Sat:6:00am-8:00pm"
        private static readonly Regex PrefixRx = new(
            @"^(?<days>[A-Za-z]{2,3}(?:-[A-Za-z]{2,3})?)\s*:\s*(?<times>.+)$",
            RegexOptions.Compiled | RegexOptions.IgnoreCase
        );

        // Matches "start - end" or "start to end"
        private static readonly Regex RangeRx = new(
            @"^(?<s>.+?)\s*(?:-|–|—|to)\s*(?<e>.+)$",
            RegexOptions.Compiled | RegexOptions.IgnoreCase
        );

        public RetailerLocationImportService(IRetailerRepository retailerRepository)
        {
            _retailerRepository = retailerRepository;
        }

        public async Task<LocationImportResult> ImportRetailerLocationsAsync(IFormFile file, RetailerMasterDTO retailerMasterDto)
        {
            var result = new LocationImportResult();
            var validLocations = new Dictionary<int, RetailerLocation>();
            var hoursList = new List<(int TempId, OperationHour Hour)>();

            string[] ExpectedHeaders =
            {
                "Location Name", "Street Address", "City", "State", "Zip Code", "Sunday Hours", "Monday Hours",
                "Tuesday Hours", "Wednesday Hours", "Thursday Hours", "Friday Hours", "Saturday Hours"
            };

            try
            {
                using var stream = new StreamReader(file.OpenReadStream());
                using var csv = new CsvReader(stream, CultureInfo.InvariantCulture);

                // Reads the header row
                csv.Read();
                csv.ReadHeader();
                // Validate the header fields
                var actualHeaders = csv.HeaderRecord;

                if (actualHeaders == null || actualHeaders.Length == 0)
                {
                    result.Errors.Add(new LocationImportError
                    {
                        Error = "Header row is missing or unreadable."
                    });
                    return result;
                }

                var missingHeaders = ExpectedHeaders
                    .Where(expected => !actualHeaders.Contains(expected, StringComparer.OrdinalIgnoreCase))
                    .ToList();

                if (missingHeaders.Any())
                {
                    result.Errors.Add(new LocationImportError
                    {
                        Error = $"Missing required CSV headers: {string.Join(", ", missingHeaders)}"
                    });
                    return result;
                }

                var header = csv.HeaderRecord!;
                var idx = new HeaderIndexes(header);

                int rowNumber = 1;
                while (csv.Read())
                {
                    rowNumber++;

                    if (IsEmptyRow(csv, idx))
                        continue;

                    try
                    {
                        var retailerLocation = new RetailerLocation
                        {
                            RetailerLocationId = 0,
                            RetailerMasterId = retailerMasterDto.Id,
                            LocationName = csv.GetField<string>(idx.LocationName) ?? retailerMasterDto.Name,
                            GMapDirection = csv.TryGetField<string>(idx.GoogleMapsDirections, out var gMap) ? gMap : default,
                            Address1 = csv.GetField<string>(idx.StreetAddress)!,
                            City = csv.GetField<string>(idx.City)!,
                            State = csv.GetField<string>(idx.State)!,
                            Zipcode = csv.GetField<string>(idx.ZipCode)!,
                            PhoneNumber = csv.TryGetField<string>(idx.PhoneNumber, out var phone) ? CleanPhone(phone) :default,
                            StoreUrl = csv.TryGetField<string>(idx.StoreUrl, out var storeurl) ? storeurl : default,
                            Latitude = csv.TryGetField<string>(idx.Latitude, out var latitude) ? latitude : default,
                            Longitude = csv.TryGetField<string>(idx.Longitude, out var longitude) ? longitude : default,
                            FirstUpdated = DateTime.UtcNow,
                            LastUpdated = DateTime.UtcNow,
                        };

                        var validationErrors = ValidateRetailerLocation(retailerLocation);
                        if (validationErrors.Any())
                        {
                            result.Errors.Add(new LocationImportError
                            {
                                RowNumber = rowNumber,
                                LocationName = $"{retailerLocation.LocationName} {retailerLocation.Address1}, {retailerLocation.City}",
                                Error = string.Join("; ", validationErrors)
                            });
                        }
                        else
                        {
                            ParseOperationHours(csv, rowNumber, hoursList, idx);
                            validLocations[rowNumber] = retailerLocation;
                        }
                    }
                    catch (Exception ex)
                    {
                        result.Errors.Add(new LocationImportError
                        {
                            RowNumber = rowNumber,
                            LocationName = csv.GetField<string>("Location Name") ?? retailerMasterDto.Name,
                            Error = $"Exception: {ex.Message}"
                        });
                    }
                }

                if (validLocations.Any())
                {
                    var (insertedCount, errorMessage) = await _retailerRepository.ReplaceRetailerLocationsAsync(retailerMasterDto.Id, validLocations, hoursList);

                    result.SuccessCount = insertedCount;
                    if (!string.IsNullOrWhiteSpace(errorMessage))
                    {
                        result.Errors.Add(new LocationImportError
                        {
                            RowNumber = 0,
                            LocationName = string.Empty,
                            Error = errorMessage
                        });
                    }
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, "Unexpected error during RetailerLocation CSV import.");
                result.Errors.Add(new LocationImportError
                {
                    RowNumber = 0,
                    LocationName = "",
                    Error = $"Exception: {ex.Message}"
                });
            }

            return result;
        }

        private class HeaderIndexes
        {
            public int LocationName, StreetAddress, City, State, ZipCode;
            public int PhoneNumber, StoreUrl, GoogleMapsDirections;
            public int Latitude, Longitude;
            public int[] DayHours;  // Sunday through Saturday

            public HeaderIndexes(string[] headers)
            {
                // map by name once
                LocationName = Array.IndexOf(headers, "Location Name");
                StreetAddress = Array.IndexOf(headers, "Street Address");
                City = Array.IndexOf(headers, "City");
                State = Array.IndexOf(headers, "State");
                ZipCode = Array.IndexOf(headers, "Zip Code");
                PhoneNumber = Array.IndexOf(headers, "Phone Number");
                StoreUrl = Array.IndexOf(headers, "Store URL");
                GoogleMapsDirections = Array.IndexOf(headers, "Google Maps Directions");
                Latitude = Array.IndexOf(headers, "Latitude");
                Longitude = Array.IndexOf(headers, "Longitude");

                DayHours = new int[7];
                for (int i = 0; i < 7; i++)
                    DayHours[i] = Array.IndexOf(headers, $"{DaysOfWeek[i]} Hours");
            }
        }

        private bool IsEmptyRow(CsvReader csv, HeaderIndexes idx)
        {
            return string.IsNullOrWhiteSpace(csv.GetField(idx.LocationName))
                && string.IsNullOrWhiteSpace(csv.GetField(idx.StreetAddress))
                && string.IsNullOrWhiteSpace(csv.GetField(idx.City))
                && string.IsNullOrWhiteSpace(csv.GetField(idx.State))
                && string.IsNullOrWhiteSpace(csv.GetField(idx.ZipCode))
                && string.IsNullOrWhiteSpace(csv.GetField(idx.PhoneNumber));
        }

        private string? CleanPhone(string? phone)
        {
            if (string.IsNullOrWhiteSpace(phone)) return null;
            var lower = phone.Trim().ToLowerInvariant();
            return lower == "see store url for phone number" ? null : phone;
        }

        private void ParseOperationHours(CsvReader csv, int tempId, List<(int TempId, OperationHour Hour)> hoursList, HeaderIndexes idx)
        {
            var raw = DaysOfWeek
               .Select((day, i) => csv.GetField(idx.DayHours[i])?.Trim() ?? "")
               .ToArray();

            // First pass: capture ANY Mon-Fri:/Sat:/Mon-Sun: prefixes
            var prefixMap = new Dictionary<string, (string? from, string? to)>(StringComparer.OrdinalIgnoreCase);

            foreach (var cell in raw.Where(r => !string.IsNullOrWhiteSpace(r)))
            {
                var m = PrefixRx.Match(cell);
                if (!m.Success) continue;

                var daysSpec = m.Groups["days"].Value;
                var timesSpec = m.Groups["times"].Value.Trim();
                var covers = ExpandDays(daysSpec);
                var (f, t) = ParseTimeRange(timesSpec);

                foreach (var d in covers)
                    prefixMap[d] = (f, t);

                // stop once we've covered all 7 days
                if (prefixMap.Count == 7) break;
            }

            // Second pass: for each weekday, apply prefixMap or parse its own cell
            for (int i = 0; i < 7; i++)
            {
                var dayName = DaysOfWeek[i];
                var cell = raw[i];

                // skip empty w/o prefix
                if (!prefixMap.ContainsKey(dayName)
                    && string.IsNullOrWhiteSpace(cell))
                    continue;

                // prefix wins
                if (prefixMap.TryGetValue(dayName, out var span))
                {
                    hoursList.Add((tempId, new OperationHour
                    {
                        DayOfWeek = dayName,
                        From = span.from,
                        To = span.to,
                        Visible = true
                    }));
                    continue;
                }

                // b) skip if this cell is *only* a prefix that doesn't apply to this day
                var pm2 = PrefixRx.Match(cell);
                if (pm2.Success)
                {
                    var applies = ExpandDays(pm2.Groups["days"].Value);
                    if (!applies.Contains(dayName))
                        continue;  // e.g. "Sat:..." in Sunday column
                                   // otherwise it would have been in prefixMap already
                    continue;
                }

                var normalized = cell.ToLowerInvariant().Trim();
                if (normalized is "see store link" 
                    or "see store link for hours" 
                    or "see store url for hours")
                    continue;

                if (normalized is "closed" or "store closed")
                {
                    hoursList.Add((tempId, new OperationHour { DayOfWeek = dayName, Visible = false }));
                    continue;
                }

                if (normalized is "open 24 hours")
                {
                    hoursList.Add((tempId, new OperationHour
                    {
                        DayOfWeek = dayName,
                        From = "00:00",
                        To = "23:59",
                        Visible = true
                    }));
                    continue;
                }

                // GENERIC RANGE (“8:00am - 8:00pm”, “11AM-7PM”, “10AM to 9PM”)
                var (fromGen, toGen) = ParseTimeRange(cell);
                if (toGen is not null)
                {
                    hoursList.Add((tempId, new OperationHour
                    {
                        DayOfWeek = dayName,
                        From = fromGen,
                        To = toGen,
                        Visible = true
                    }));
                    continue;
                }

                // FALLBACK: preserve whatever was there
                if (!string.IsNullOrWhiteSpace(cell))
                {
                    hoursList.Add((tempId, new OperationHour
                    {
                        DayOfWeek = dayName,
                        From = cell,
                        To = null,
                        Visible = true
                    }));
                }
            }
        }

        /// <summary>
        /// Expands "Mon-Fri" → ["Monday","Tuesday",...,"Friday"],
        /// "Sat" → ["Saturday"], "Mon-Sun" → all days.
        /// Handles wrap-around.
        /// </summary>
        private static List<string> ExpandDays(string daysSpec)
        {
            var result = new List<string>();
            var ds = daysSpec.Trim().ToLowerInvariant();

            if (ds.Contains('-'))
            {
                var parts = ds.Split('-', 2, StringSplitOptions.TrimEntries);
                if (AbbrevToIndex.TryGetValue(parts[0], out var start)
                 && AbbrevToIndex.TryGetValue(parts[1], out var end))
                {
                    var idx = start;
                    do
                    {
                        result.Add(DaysOfWeek[idx]);
                        idx = (idx + 1) % 7;
                    }
                    while (idx != (end + 1) % 7);
                }
            }
            else if (AbbrevToIndex.TryGetValue(ds, out var single))
            {
                result.Add(DaysOfWeek[single]);
            }

            return result;
        }

        /// <summary>
        /// Parses "start - end" (dash or "to"), then normalizes AM/PM
        /// and returns ("HH:mm","HH:mm"), or (raw,null) if no two-part.
        /// </summary>
        private static (string? from, string? to) ParseTimeRange(string input)
        {
            if (string.IsNullOrWhiteSpace(input))
                return (input, null);

            input = input.Trim();
            var m = RangeRx.Match(input);
            if (!m.Success) return (input, null);

            var sRaw = NormalizeSpaces(m.Groups["s"].Value);
            var eRaw = NormalizeSpaces(m.Groups["e"].Value);

            return (
               TimeHelper.ConvertTo24HourFormat(sRaw),
               TimeHelper.ConvertTo24HourFormat(eRaw)
           );
        }

        /// <summary>Normalize NBSPs and trim.</summary>
        private static string NormalizeSpaces(string s) =>
            s.Replace('\u202f', ' ')
             .Replace('\u00A0', ' ')
             .Trim();

        private List<string> ValidateRetailerLocation(RetailerLocation location)
        {
            var errors = new List<string>();

            if (string.IsNullOrWhiteSpace(location.LocationName))
                errors.Add("LocationName is required.");

            if (string.IsNullOrWhiteSpace(location.Address1))
                errors.Add("Address1 is required.");

            if (string.IsNullOrWhiteSpace(location.City))
                errors.Add("City is required.");

            if (string.IsNullOrWhiteSpace(location.State))
                errors.Add("State is required.");

            if (string.IsNullOrWhiteSpace(location.Zipcode))
                errors.Add("Zipcode is required.");

            return errors;
        }
    }
}
