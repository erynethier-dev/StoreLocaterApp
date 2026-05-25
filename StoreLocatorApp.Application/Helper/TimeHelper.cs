using Serilog;

namespace StoreLocatorApp.Application.Helper
{
    public static class TimeHelper
    {
        public static string? ConvertTo24HourFormat(string? input)
        {
            if (string.IsNullOrWhiteSpace(input))
                return input;

            try
            {
                input = input.Trim();

                if (TimeOnly.TryParse(input, out var time))
                {
                    return time.ToString("HH:mm");
                }

                if (DateTime.TryParse(input, out var dateTime))
                {
                    return dateTime.ToString("HH:mm");
                }

                if (int.TryParse(input, out int hoursOnly) && hoursOnly < 24)
                {
                    return new TimeOnly(hoursOnly, 0).ToString("HH:mm");
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, "Error occured during convert time to 24 Hour Format");
            }
            return input; // unparseable - return original
        }
    }
}
