using Microsoft.Extensions.Configuration;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Helper;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Common.Models;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;
using StoreLocatorApp.Domain.Interfaces.Integrations;

namespace StoreLocatorApp.Application.Services
{
    public class LocationService : ILocationService
    {
        private readonly ILocationRepository _locationRepository;
        private readonly IMapDesignerService _mapDesignerService;
        private readonly int shopId = 0;

        public LocationService(
                 ILocationRepository locationRepository,
                 IMapDesignerService mapDesignerService,
                 IShopContext shopContext)
        {
            _locationRepository = locationRepository;
            _mapDesignerService = mapDesignerService;
            shopId = shopContext.GetShopId();
        }

        public async Task<List<LocationResponse>> GetAllLocationsAsync()
        {
            // Load Map Designer Settings
            MapDesignerDTO? mapDesigner = await _mapDesignerService.GetMapDesignerAsync();
            
            // Load Manual + ShopifyB2B + Faire Locations
            List<Location> locations = await _locationRepository.GetAllLocationsAsync(shopId);

            // Map Manuals
            return locations.Select(l => MapToLocationResponse(l, mapDesigner)).ToList();
        }

        public async Task<LocationDTO?> GetLocationByIdAsync(int locationId)
        {
            Location? location = await _locationRepository.GetLocationByIdAsync(locationId, shopId);
            if (location != null)
            {
                MapDesignerDTO? mapDesigner = await _mapDesignerService.GetMapDesignerAsync();
                return MapToLocationDTO(location, mapDesigner);
            }
            return null;
        }
        public async Task<List<LocationDTO>> GetLocationsByIdsAsync(List<int> locationIds)
        {
            var locations = await _locationRepository.GetLocationsByIdsAsync(locationIds, shopId);
            return locations.Select(l => MapToLocationDTO(l, null)).ToList();
        }
        public async Task<LocationDTO> CreateLocationAsync(LocationDTO locationDTO)
        {
            locationDTO.Id = 0;
            locationDTO.Source = Constants.MANUAL;
            Location createdLocation = await _locationRepository.CreateLocationAsync(MapToLocationEntity(locationDTO, shopId));
            return MapToLocationDTO(createdLocation, null);
        }

        public async Task<LocationDTO> UpdateLocationAsync(LocationDTO locationDTO)
        {
            Location updatedLocation = await _locationRepository.UpdateLocationAsync(MapToLocationEntity(locationDTO, shopId));
            return MapToLocationDTO(updatedLocation, null);
        }

        public async Task DeleteLocationAsync(int locationId)
        {
            await _locationRepository.DeleteLocationAsync(locationId, shopId);
        }

        public async Task<LocationInsights> GetInsightsAsync(char rangeType)
        {
            DateTime fromDate = rangeType switch
            {
                'd' => DateTime.UtcNow.AddDays(-1),
                'w' => DateTime.UtcNow.AddDays(-7),
                'm' => DateTime.UtcNow.AddMonths(-1),
                'y' => DateTime.UtcNow.AddYears(-1),
                _ => throw new ArgumentOutOfRangeException(nameof(rangeType))
            };
            var insights = await _locationRepository.GetInsightsAsync(shopId, fromDate);
            return new LocationInsights
            {
                NewLocations = insights.NewLocations,
                UpdatedLocations = insights.UpdatedLocations,
                Clicks = insights.Clicks,
                PageViews = insights.PageViews
            };
        }

        public async Task<bool> IncrementClicksAsync()
        {
            return await _locationRepository.IncrementClicksAsync(shopId);
        }

        public async Task<bool> IncrementPageViewsAsync()
        {
            return await _locationRepository.IncrementPageViewsAsync(shopId);
        }

        private LocationDTO MapToLocationDTO(Location location, MapDesignerDTO? mapDefault)
        {
            return new LocationDTO
            {
                Id = location.LocationId,
                Location = location.LocationName,
                Address = new AddressDTO
                {
                    Address1 = location.Address?.Address1 ?? string.Empty,
                    Address2 = location.Address?.Address2 ?? string.Empty,
                    City = location.Address?.City ?? string.Empty,
                    State = location.Address?.State ?? string.Empty,
                    Zipcode = location.Address?.Zipcode ?? string.Empty
                },
                Phone = location.PhoneNumber,
                Website = location.Website,
                Socials = location.Socials?.Select(s => new SocialMediaDTO { Type = s.Type, Url = s.Url }).ToList(),
                Hrs = location.Hrs.Select(h => new OperationHourDTO { DayOfWeek = h.DayOfWeek, From = h.From, To = h.To, Visible = h.Visible }).ToList(),
                Logo = location.Logo,
                Marker = location.Marker != null ? new MarkerDTO
                {
                    Custom = location.Marker.Custom,
                    Preset = location.Marker.Preset,
                    Width = location.Marker.Width ?? string.Empty, // Ensure required property is set
                    Height = location.Marker.Height ?? string.Empty, // Ensure required property is set
                    Color = location.Marker.Color ?? string.Empty // Ensure required property is set
                } : MapMarker(mapDefault),
                Tags = location.Tags ?? new List<string>(),
                Visible = location.Visible,
                Source = location.Source,
                Added = location.FirstUpdated,
                Updated = location.LastUpdated,
                Latitude = location.Latitude,
                Longitude = location.Longitude,
                Directions = location.Directions
            };
        }

        private Location MapToLocationEntity(LocationDTO dto, int shopId)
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
            location.LocationId = dto.Id;
            location.PhoneNumber = dto.Phone;
            location.Website = dto.Website;
            location.Socials = dto.Socials?.Select(s => new SocialMedia { Type = s.Type, Url = s.Url }).ToList();
            location.Hrs = dto.Hrs.Select(h => new OperationHour
            {
                DayOfWeek = h.DayOfWeek,
                From = h.From,
                To = h.To,
                Visible = h.Visible
            }).ToList();
            location.Logo = dto.Logo;
            location.Marker = dto.Marker != null ? new Marker
            {
                Custom = dto.Marker.Custom,
                Preset = dto.Marker.Preset,
                Width = dto.Marker.Width,
                Height = dto.Marker.Height,
                Color = dto.Marker.Color
            } : null;
            location.Tags = dto.Tags?.Count > 0 ? dto.Tags : null;
            location.Visible = dto.Visible;
            location.FirstUpdated = dto.Added ?? DateTime.UtcNow;
            location.LastUpdated = DateTime.UtcNow;
            location.Latitude = dto.Latitude;
            location.Longitude = dto.Longitude;
            location.Directions = dto.Directions;

            return location;
        }

        private LocationResponse MapToLocationResponse(Location location, MapDesignerDTO? mapDefault)
        {
            return new LocationResponse
            {
                Id = location.LocationId.ToString(),
                Location = location.LocationName,
                Address = new AddressDTO
                {
                    Address1 = location.Address?.Address1 ?? string.Empty,
                    Address2 = location.Address?.Address2 ?? string.Empty,
                    City = location.Address?.City ?? string.Empty,
                    State = location.Address?.State ?? string.Empty,
                    Zipcode = location.Address?.Zipcode ?? string.Empty
                },
                Phone = location.PhoneNumber,
                Website = location.Website,
                Socials = location.Socials?.Select(s => new SocialMediaDTO { Type = s.Type, Url = s.Url }).ToList(),
                Hrs = location.Hrs.Select(h => new OperationHourDTO { DayOfWeek = h.DayOfWeek, From = h.From, To = h.To, Visible = h.Visible }).ToList(),
                Logo = location.Logo,
                Marker = location.Marker != null ? new MarkerDTO
                {
                    Custom = location.Marker.Custom,
                    Preset = location.Marker.Preset,
                    Width = location.Marker.Width ?? string.Empty, // Ensure required property is set
                    Height = location.Marker.Height ?? string.Empty, // Ensure required property is set
                    Color = location.Marker.Color ?? string.Empty // Ensure required property is set
                } : MapMarker(mapDefault),
                Tags = location.Tags ?? new List<string>(),
                Visible = location.Visible,
                Source = location.Source,
                Added = location.FirstUpdated,
                Updated = location.LastUpdated,
                Latitude = location.Latitude,
                Longitude = location.Longitude,
                Directions = location.Directions
            };
        }

        private MarkerDTO MapMarker(MapDesignerDTO? mapDesigner)
        {
            return new MarkerDTO
            {
                Custom = mapDesigner?.MarkerCustom,
                Preset = mapDesigner?.MarkerPreset,
                Width = mapDesigner?.MarkerWidth ?? string.Empty,
                Height = mapDesigner?.MarkerHeight ?? string.Empty,
                Color = mapDesigner?.MarkerColor ?? string.Empty
            };
        }
    }
}
