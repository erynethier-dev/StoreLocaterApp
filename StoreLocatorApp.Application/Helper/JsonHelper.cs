using Microsoft.EntityFrameworkCore;
using StoreLocatorApp.Domain.Entities;
using System.Text.Json;

namespace StoreLocatorApp.Application.Helper
{
    public static class JsonHelper
    {
        public static string GetStringProperty(JsonElement element, string propertyName)
        {
            if (element.TryGetProperty(propertyName, out JsonElement property))
            {
                return property.GetString() ?? string.Empty;
            }
            return string.Empty;
        }

        public static string? GetDoubleProperty(JsonElement element, string propertyName)
        {
            if (element.TryGetProperty(propertyName, out JsonElement property) && property.ValueKind == JsonValueKind.Number)
            {
                return property.GetDouble().ToString();
            }
            return default;
        }

        public static bool GetBooleanProperty(JsonElement element, string propertyName)
        {
            if (element.TryGetProperty(propertyName, out JsonElement property))
            {
                return property.GetBoolean();
            }
            return false;
        }

        public static List<SocialMedia> ParseSocials(JsonElement gkgData)
        {
            if (gkgData.TryGetProperty("profiles", out var profilesEl)
                && profilesEl.ValueKind == JsonValueKind.Array)
            {
                return profilesEl.EnumerateArray()
                    .Select(p => new SocialMedia
                    {
                        Type = GetStringProperty(p, "name"),      // e.g. "Instagram"
                        Url = GetStringProperty(p, "link"),      // e.g. "https://…"
                    })
                    .ToList();
            }
            return new List<SocialMedia>();
        }
    }
}
