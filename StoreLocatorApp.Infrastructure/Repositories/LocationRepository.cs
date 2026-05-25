using Microsoft.EntityFrameworkCore;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;
using StoreLocatorApp.Domain.Models;
using StoreLocatorApp.Infrastructure.Data;
using StoreLocatorApp.Infrastructure.Helper;
using System.Numerics;

namespace StoreLocatorApp.Infrastructure.Repositories
{
    public class LocationRepository : ILocationRepository
    {
        private readonly SLContext _context;

        public LocationRepository(SLContext context)
        {
            _context = context;
        }

        public async Task<List<Location>> GetAllLocationsAsync(int shopId)
        {
            ShopSubscription? currentSub = await _context.ShopSubscriptions
                                          .Include(x => x.Plan)
                                          .Where(x =>
                                                    x.ShopId == shopId &&
                                                    (
                                                        x.Status == Constants.ACTIVE
                                                        || (x.Status == Constants.ON_TRIAL && x.TrialEndDate.HasValue && x.TrialEndDate.Value > DateTime.UtcNow)
                                                    )
                                                 )
                                          .OrderByDescending(x => x.ShopSubscriptionId)
                                          .AsNoTracking()
                                          .FirstOrDefaultAsync();

            PlanMaster plan;
            if (currentSub == null)
            {
                plan = await _context.PlanMasters
                    .AsNoTracking()
                    .FirstAsync(p => p.IsFree == true);
            }
            else
            {
                plan = currentSub.Plan!;
            }

            var allowedSources = new List<string> { Constants.MANUAL };
            if (plan.ShopifyB2BIntegrations) allowedSources.Add(Constants.SHOPIFYB2B);
            if (plan.FaireIntegration) allowedSources.Add(Constants.FAIRE);

            IQueryable<Location> query = _context.Locations
                                           .Where(l => l.ShopId == shopId && allowedSources.Contains(l.Source))
                                           .Include(l => l.Address)
                                           .Include(l => l.Socials)
                                           .Include(l => l.Hrs)
                                           .Include(l => l.Marker)
                                           .AsNoTracking();

            if (plan.MaxLocations > 0)
                query = query.Take(plan.MaxLocations);

            return await query.ToListAsync();
        }

        public async Task<Location?> GetLocationByIdAsync(int locationId, int shopId)
        {
            return await _context.Locations
                .Include(l => l.Address)
                .Include(l => l.Socials)
                .Include(l => l.Hrs)
                .Include(l => l.Marker)
                .AsNoTracking()
                .FirstOrDefaultAsync(l => l.LocationId == locationId && l.ShopId == shopId);
        }

        public async Task<List<Location>> GetLocationsByIdsAsync(List<int> locationIds, int shopId)
        {
            return await _context.Locations
                .Include(l => l.Address)
                .Include(l => l.Hrs)
                .Where(l => locationIds.Contains(l.LocationId) && l.ShopId == shopId)
                .AsNoTracking()
                .ToListAsync();
        }

        public async Task<Location> CreateLocationAsync(Location location)
        {
            _context.Locations.Add(location);
            await _context.SaveChangesAsync();
            return location;
        }

        public async Task<int> CreateLocationsBulkAsync(List<Location> locations)
        {
            await _context.Locations.AddRangeAsync(locations);
            await _context.SaveChangesAsync();
            return locations.Count;
        }

        public async Task<Location> UpdateLocationAsync(Location updatedLocation)
        {
            var existingLocation = await _context.Locations
                .Include(l => l.Address)
                .Include(l => l.Socials)
                .Include(l => l.Hrs)
                .Include(l => l.Marker)
                .FirstAsync(l => l.LocationId == updatedLocation.LocationId && l.ShopId == updatedLocation.ShopId);

            existingLocation.LocationName = updatedLocation.LocationName;
            existingLocation.PhoneNumber = updatedLocation.PhoneNumber;
            existingLocation.Website = updatedLocation.Website;
            existingLocation.Logo = updatedLocation.Logo;
            existingLocation.Visible = updatedLocation.Visible;
            existingLocation.Source = updatedLocation.Source;
            existingLocation.Latitude = updatedLocation.Latitude;
            existingLocation.Longitude = updatedLocation.Longitude;

            if (!string.IsNullOrEmpty(updatedLocation.Directions))
                existingLocation.Directions = updatedLocation.Directions;

            // Update Address (1:1)
            if (updatedLocation.Address != null)
            {
                existingLocation.Address.Address1 = updatedLocation.Address.Address1;
                existingLocation.Address.Address2 = updatedLocation.Address.Address2;
                existingLocation.Address.City = updatedLocation.Address.City;
                existingLocation.Address.State = updatedLocation.Address.State;
                existingLocation.Address.Zipcode = updatedLocation.Address.Zipcode;
            }

            // Update Marker (1:1, nullable)
            if (updatedLocation.Marker != null)
            {
                if (existingLocation.Marker == null)
                {
                    existingLocation.Marker = updatedLocation.Marker;
                }
                else
                {
                    existingLocation.Marker.Custom = updatedLocation.Marker.Custom;
                    existingLocation.Marker.Preset = updatedLocation.Marker.Preset;
                    existingLocation.Marker.Width = updatedLocation.Marker.Width;
                    existingLocation.Marker.Height = updatedLocation.Marker.Height;
                    existingLocation.Marker.Color = updatedLocation.Marker.Color;
                }
            }

            // Update Socials (1:N)
            if (updatedLocation.Socials != null && updatedLocation.Socials.Any())
            {
                if (existingLocation.Socials == null)
                    existingLocation.Socials = new List<SocialMedia>();
                else
                    existingLocation.Socials.Clear();
                foreach (var social in updatedLocation.Socials)
                {
                    existingLocation.Socials.Add(social);
                }
            }
            else
            {
                existingLocation.Socials = null;
            }

            // Update Operation Hours
            if (updatedLocation.Hrs != null)
            {
                if (existingLocation.Hrs == null)
                    existingLocation.Hrs = new List<OperationHour>();
                else
                    existingLocation.Hrs.Clear();

                foreach (var hrs in updatedLocation.Hrs)
                {
                    existingLocation.Hrs.Add(hrs);
                }
            }

            existingLocation.Tags = (updatedLocation.Tags != null && updatedLocation.Tags.Any())
                                    ? new List<string>(updatedLocation.Tags)
                                    : null;

            existingLocation.LastUpdated = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return existingLocation;
        }

        public async Task DeleteLocationAsync(int locationId, int shopId)
        {
            var existingLocation = await _context.Locations
                .Include(l => l.Address)
                .Include(l => l.Socials)
                .Include(l => l.Hrs)
                .Include(l => l.Marker)
                .FirstAsync(l => l.LocationId == locationId && l.ShopId == shopId);

            _context.Locations.Remove(existingLocation);
            await _context.SaveChangesAsync();
        }

        public async Task<LocationInsights> GetInsightsAsync(int shopId, DateTime fromDate)
        {
            int newLocations = await _context.Locations
                .CountAsync(l => l.ShopId == shopId && l.FirstUpdated >= fromDate);
            int updatedLocations = await _context.Locations
                .CountAsync(l => l.ShopId == shopId && l.LastUpdated >= fromDate);

            var fromDateOnly = DateOnly.FromDateTime(fromDate.Date);

            var agg = await _context.ShopMetrics
                .Where(m => m.ShopId == shopId && m.Date >= fromDateOnly)
                .GroupBy(_ => 1)
                .Select(g => new
                {
                    Clicks = g.Sum(x => (int?)x.Clicks) ?? 0,
                    PageViews = g.Sum(x => (int?)x.PageViews) ?? 0
                })
                .FirstOrDefaultAsync()
                ?? new { Clicks = 0, PageViews = 0 };

            return new LocationInsights
            {
                NewLocations = newLocations,
                UpdatedLocations = updatedLocations,
                Clicks = agg.Clicks,
                PageViews = agg.PageViews
            };
        }

        public async Task<bool> IncrementClicksAsync(int shopId)
        {
            DateOnly today = DateOnly.FromDateTime(DateTime.UtcNow);
            ShopMetric? metric = await _context.ShopMetrics
                  .FirstOrDefaultAsync(m => m.ShopId == shopId && m.Date == today);

            if (metric is null)
            {
                metric = new ShopMetric
                {
                    ShopId = shopId,
                    Date = today,
                    Clicks = 1,
                    PageViews = 0
                };
                _context.ShopMetrics.Add(metric);
            }
            else
            {
                metric.Clicks++;
            }
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> IncrementPageViewsAsync(int shopId)
        {
            DateOnly today = DateOnly.FromDateTime(DateTime.UtcNow);
            var metric = await _context.ShopMetrics
                  .FirstOrDefaultAsync(m => m.ShopId == shopId && m.Date == today);

            if (metric is null)
            {
                metric = new ShopMetric
                {
                    ShopId = shopId,
                    Date = today,
                    Clicks = 0,
                    PageViews = 1
                };
                _context.ShopMetrics.Add(metric);
            }
            else
            {
                metric.PageViews++;
            }
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<Location?> GetLocationBySerpApiQueryAsync(int shopId, string searchQuery)
        {
            return await _context.Locations
                .FirstOrDefaultAsync(l => l.ShopId == shopId && l.SerpApiQuery == searchQuery);
        }
    }
}
