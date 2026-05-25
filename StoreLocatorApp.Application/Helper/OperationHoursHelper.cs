using StoreLocatorApp.Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace StoreLocatorApp.Application.Helper
{
    public static class OperationHoursHelper
    {
        public static List<OperationHour> ParseOperationHours(JsonElement hoursElement)
        {
            var list = new List<OperationHour>();

            foreach (var day in hoursElement.EnumerateObject())
            {
                // Pascal-case the day name
                string dayName = char.ToUpper(day.Name[0]) + day.Name[1..];

                // Raw strings
                var opensRaw = day.Value.TryGetProperty("opens", out var oEl) ? oEl.GetString() : null;
                var closesRaw = day.Value.TryGetProperty("closes", out var cEl) ? cEl.GetString() : null;

                // closed?
                if (string.IsNullOrWhiteSpace(opensRaw) ||
                    opensRaw.Equals("closed", StringComparison.OrdinalIgnoreCase))
                {
                    list.Add(new OperationHour
                    {
                        DayOfWeek = dayName,
                        From = null,
                        To = null,
                        Visible = false
                    });
                    continue;
                }

                string? from = null, to = null;
                bool handled = false;

                // CASE 2: two-span day if both contain commas and split into exactly 2 parts
                if (opensRaw.Contains(',') && (closesRaw ?? "").Contains(','))
                {
                    var openParts = opensRaw.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                              .Select(NormalizeSpaces).ToList();
                    var closeParts = (closesRaw ?? "")
                                              .Split(',', StringSplitOptions.RemoveEmptyEntries)
                                              .Select(NormalizeSpaces).ToList();

                    if (openParts.Count == 2 && closeParts.Count == 2)
                    {
                        // first span
                        var o1 = EnsureAmPm(openParts[0], closeParts[0]);
                        var c1 = EnsureAmPm(closeParts[0], o1);
                        var f1 = TimeHelper.ConvertTo24HourFormat(o1);
                        var t1 = TimeHelper.ConvertTo24HourFormat(c1);

                        // second span
                        var o2 = EnsureAmPm(openParts[1], closeParts[1]);
                        var c2 = EnsureAmPm(closeParts[1], o2);
                        var f2 = TimeHelper.ConvertTo24HourFormat(o2);
                        var t2 = TimeHelper.ConvertTo24HourFormat(c2);

                        from = $"{f1} - {t1}";
                        to = $"{f2} - {t2}";
                        handled = true;
                    }
                }

                if (!handled)
                {
                    // CASE 1: single-span day
                    var f24 = TimeHelper.ConvertTo24HourFormat(opensRaw);
                    var t24 = TimeHelper.ConvertTo24HourFormat(closesRaw);

                    // if both parsed successfully (i.e. they changed), use them
                    if (f24 != opensRaw && t24 != closesRaw)
                    {
                        from = f24;
                        to = t24;
                        handled = true;
                    }
                }

                if (!handled)
                {
                    // FALLBACK: keep raw
                    from = opensRaw;
                    to = closesRaw;
                }

                list.Add(new OperationHour
                {
                    DayOfWeek = dayName,
                    From = from,
                    To = to,
                    Visible = true
                });
            }

            return list;
        }

        /// <summary>
        /// If <paramref name="value"/> already contains am/pm, leave it.
        /// Otherwise, if <paramref name="reference"/> mentions PM, append " PM",
        /// or if it mentions AM, append " AM".
        /// </summary>
        static string EnsureAmPm(string? value, string? reference)
        {
            if (value is null) return "";
            if (Regex.IsMatch(value, @"\b(a\.?m\.?|p\.?m\.?)\b", RegexOptions.IgnoreCase))
                return value;

            if (reference is not null &&
                Regex.IsMatch(reference, @"\bp\.?m\.?\b", RegexOptions.IgnoreCase))
            {
                return value + " PM";
            }
            return value + " AM";
        }

        /// <summary>Convert any unicode-space to a normal space and trim.</summary>
        private static string NormalizeSpaces(string s) =>
            s.Replace('\u202f', ' ')   // narrow no-break space
             .Replace('\u00A0', ' ')   // no-break space
             .Trim();
    }
}
