using CsvHelper;
using StoreLocatorApp.Application.Interfaces;
using System.Globalization;

namespace StoreLocatorApp.Application.Services
{
    public class LocationExportService : ILocationExportService
    {
        private readonly ILocationService _locationService;
        public LocationExportService(ILocationService locationService)
        {
            _locationService = locationService;
        }

        public async Task<byte[]> ExportLocationsToCsvAsync(List<int> locationIds)
        {
            var locations = await _locationService.GetLocationsByIdsAsync(locationIds);

            using var memoryStream = new MemoryStream();
            using var streamWriter = new StreamWriter(memoryStream);
            using var csvWriter = new CsvWriter(streamWriter, CultureInfo.InvariantCulture);

            // Header
            csvWriter.WriteField("LocationName");
            csvWriter.WriteField("Address1");
            csvWriter.WriteField("Address2");
            csvWriter.WriteField("City");
            csvWriter.WriteField("State");
            csvWriter.WriteField("Zipcode");
            csvWriter.WriteField("PhoneNumber");
            csvWriter.WriteField("Website");
            foreach (var day in Enum.GetNames(typeof(DayOfWeek)))
            {
                csvWriter.WriteField($"{day}_Hours");
            }
            csvWriter.NextRecord();

            // Records
            foreach (var loc in locations)
            {
                csvWriter.WriteField(loc.Location);
                csvWriter.WriteField(loc.Address?.Address1);
                csvWriter.WriteField(loc.Address?.Address2);
                csvWriter.WriteField(loc.Address?.City);
                csvWriter.WriteField(loc.Address?.State);
                csvWriter.WriteField(loc.Address?.Zipcode);
                csvWriter.WriteField(loc.Phone);
                csvWriter.WriteField(loc.Website);

                foreach (var day in Enum.GetNames(typeof(DayOfWeek)))
                {
                    var hrs = loc.Hrs?.FirstOrDefault(h => h.DayOfWeek.Equals(day, StringComparison.OrdinalIgnoreCase));
                    if (hrs == null || !hrs.Visible)
                        csvWriter.WriteField("Closed");
                    else
                        csvWriter.WriteField($"{hrs.From}-{hrs.To}");
                }

                csvWriter.NextRecord();
            }

            streamWriter.Flush();
            return memoryStream.ToArray();
        }
    }

}
