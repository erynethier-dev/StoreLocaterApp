using Microsoft.EntityFrameworkCore;
using Serilog;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces.Integrations;
using StoreLocatorApp.Infrastructure.Data;

namespace StoreLocatorApp.Infrastructure.Repositories.Integrations
{
    public class ShopifyB2BRepository : IShopifyB2BRepository
    {
        private readonly SLContext _context;
        public ShopifyB2BRepository(SLContext context)
        {
            _context = context;
        }

        public async Task<ShopifyB2B?> GetShopifyB2BDetailsAsync(int shopId)
        {
            return await _context.ShopifyB2Bs.AsNoTracking().FirstOrDefaultAsync(x => x.ShopId == shopId);
        }

        public async Task<ShopifyB2B> IntegrateShopifyB2BAsync(ShopifyB2B shopifyB2B)
        {
            _context.ShopifyB2Bs.Add(shopifyB2B);
            await _context.SaveChangesAsync();
            return shopifyB2B;
        }

        public async Task<ShopifyB2B> UpdateShopifyB2BAsync(ShopifyB2B updatedShopifyB2B)
        {
            ShopifyB2B existingDetails = await _context.ShopifyB2Bs.FirstAsync(x => x.ShopId == updatedShopifyB2B.ShopId);

            existingDetails.IsSameB2BStore = updatedShopifyB2B.IsSameB2BStore;
            existingDetails.B2BStoreUrl = updatedShopifyB2B.B2BStoreUrl;
            existingDetails.AccessToken = updatedShopifyB2B.AccessToken;
            existingDetails.SyncType = updatedShopifyB2B.SyncType;
            existingDetails.SyncFrequencyMasterId = updatedShopifyB2B.SyncFrequencyMasterId;
            await _context.SaveChangesAsync();
            return existingDetails;
        }

        public async Task<(bool success, string errorMessage)> RevokeShopifyB2BAccessAsync(int shopId)
        {
            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                List<Location> locations = await _context.Locations.Where(x => x.ShopId == shopId && !string.IsNullOrEmpty(x.ShopifyB2BOrderId)).ToListAsync();
                _context.Locations.RemoveRange(locations);
                await _context.SaveChangesAsync();

                ShopifyB2B shopifyB2B = await _context.ShopifyB2Bs.FirstAsync(x => x.ShopId == shopId);
                _context.ShopifyB2Bs.Remove(shopifyB2B);
                await _context.SaveChangesAsync();

                await transaction.CommitAsync();
                return (true, string.Empty);
            }
            catch (Exception ex)
            {
                Log.Error(ex, $"Error occured while RevokeShopifyB2BAccess. ShopId: {shopId}");
                await transaction.RollbackAsync();
                return (false, ex.Message);
            }
        }

        public async Task SyncLocationAsync(Location location)
        {
            Location? existingLocation = await _context.Locations
                    .Include(l => l.Address)
                    .Include(l => l.Socials)
                    .Include(l => l.Hrs)
                    .Include(l => l.Marker)
                    .FirstOrDefaultAsync(x => x.ShopifyB2BOrderId == location.ShopifyB2BOrderId && x.ShopId == location.ShopId);

            if (existingLocation is not null)
            {
                if (string.IsNullOrEmpty(existingLocation.LocationName))
                    existingLocation.LocationName = location.LocationName;

                if (existingLocation.Address is not null && location.Address is not null)
                {
                    if (string.IsNullOrEmpty(existingLocation.Address.Address1))
                        existingLocation.Address.Address1 = location.Address.Address1;
                    if (string.IsNullOrEmpty(existingLocation.Address.Address2))
                        existingLocation.Address.Address2 = location.Address.Address2;
                    if (string.IsNullOrEmpty(existingLocation.Address.City))
                        existingLocation.Address.City = location.Address.City;
                    if (string.IsNullOrEmpty(existingLocation.Address.State))
                        existingLocation.Address.State = location.Address.State;
                    if (string.IsNullOrEmpty(existingLocation.Address.Zipcode))
                        existingLocation.Address.Zipcode = location.Address.Zipcode;
                }

                if (string.IsNullOrEmpty(existingLocation.PhoneNumber))
                    existingLocation.PhoneNumber = location.PhoneNumber;
                if (string.IsNullOrWhiteSpace(existingLocation.Website))
                    existingLocation.Website = location.Website;

                if (string.IsNullOrEmpty(existingLocation.Latitude))
                    existingLocation.Latitude = location.Latitude;
                if (string.IsNullOrEmpty(existingLocation.Longitude))
                    existingLocation.Longitude = location.Longitude;

                if(string.IsNullOrEmpty(existingLocation.SerpApiQuery))
                    existingLocation.SerpApiQuery = location.SerpApiQuery;

                if (string.IsNullOrEmpty(existingLocation.Directions))
                    existingLocation.Directions = location.Directions;

                if (location.Hrs != null)
                {
                    foreach (var incomingHour in location.Hrs)
                    {
                        var match = existingLocation.Hrs
                            .FirstOrDefault(h => h.DayOfWeek.ToLower() == incomingHour.DayOfWeek.ToLower());

                        if (match is null)
                        {
                            incomingHour.LocationId = existingLocation.LocationId;
                            _context.OperationHours.Add(incomingHour);
                        }
                    }
                }

                if (location.Socials != null)
                {
                    foreach (var incomingSocial in location.Socials)
                    {
                        var match = existingLocation.Socials?
                            .FirstOrDefault(s => s.Type?.Equals(incomingSocial.Type, StringComparison.OrdinalIgnoreCase) == true);

                        if (match is null)
                        {
                            incomingSocial.LocationId = existingLocation.LocationId;
                            _context.SocialMedias.Add(incomingSocial);
                        }
                    }
                }

                existingLocation.LastUpdated = DateTime.UtcNow;
            }
            else
            {
                location.FirstUpdated = DateTime.UtcNow;
                location.LastUpdated = DateTime.UtcNow;
                _context.Locations.Add(location);
            }
            await _context.SaveChangesAsync();
        }

        public async Task UpdateSyncDateAsync(int shopifyB2BId)
        {
            ShopifyB2B? existingDetails = await _context.ShopifyB2Bs.FirstOrDefaultAsync(x => x.ShopifyB2BId == shopifyB2BId);

            if (existingDetails is not null)
            {
                existingDetails.LastSynced = DateTime.UtcNow;
                await _context.SaveChangesAsync();
            }
        }
    }
}
