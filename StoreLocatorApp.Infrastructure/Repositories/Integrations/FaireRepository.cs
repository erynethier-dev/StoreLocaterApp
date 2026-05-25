using Microsoft.EntityFrameworkCore;
using Serilog;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces.Integrations;
using StoreLocatorApp.Infrastructure.Data;

namespace StoreLocatorApp.Infrastructure.Repositories.Integrations
{

    public class FaireRepository : IFaireRepository
    {
        private readonly SLContext _context;
        public FaireRepository(SLContext context)
        {
            _context = context;
        }

        public async Task<Faire?> GetFaireDetailsAsync(int shopId)
        {
            return await _context.Faires.Where(x => x.ShopId == shopId)
                .AsNoTracking()
                .FirstOrDefaultAsync();
        }

        public async Task<Faire> SaveFaireDetailsAsync(Faire faire)
        {

            await _context.Faires.AddAsync(faire);
            await _context.SaveChangesAsync();
            return faire;
        }

        public async Task SyncLocationAsync(Location location)
        {
            Location? existingLocation = await _context.Locations
                    .Include(l => l.Address)
                    .Include(l => l.Socials)
                    .Include(l => l.Hrs)
                    .Include(l => l.Marker)
                    .FirstOrDefaultAsync(x => x.FaireRetailerId == location.FaireRetailerId && x.ShopId == location.ShopId);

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

                if (string.IsNullOrEmpty(existingLocation.SerpApiQuery))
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

        public async Task UpdateSyncDateAsync(int faireId)
        {
            Faire? existingDetails = await _context.Faires.FirstOrDefaultAsync(x => x.FaireId == faireId);

            if (existingDetails is not null)
            {
                existingDetails.LastSynced = DateTime.UtcNow;
                await _context.SaveChangesAsync();
            }
        }

        public async Task<bool> RevokeAccessTokenAsync(int shopId)
        {
            using var transaction = await _context.Database.BeginTransactionAsync();
            try
            {
                List<Location> locations = await _context.Locations.Where(x => x.ShopId == shopId && !string.IsNullOrEmpty(x.FaireRetailerId)).ToListAsync();
                _context.Locations.RemoveRange(locations);
                await _context.SaveChangesAsync();

                Faire faire = await _context.Faires.FirstAsync(x => x.ShopId == shopId);
                _context.Faires.Remove(faire);
                await _context.SaveChangesAsync();

                await transaction.CommitAsync();
                return true;
            }
            catch (Exception ex)
            {
                Log.Error(ex, $"Error occured while RevokeFaireAccessToken. ShopId: {shopId}");
                await transaction.RollbackAsync();
                return false;
            }
        }

        public async Task UpdateSyncPreferenceAsync(int shopId, string syncType, int? frequencyId)
        {
            Faire? existingDetails = await _context.Faires
                .Where(x => x.ShopId == shopId)
                .FirstOrDefaultAsync();

            if (existingDetails != null)
            {
                existingDetails.SyncType = syncType;
                existingDetails.SyncFrequencyMasterId = frequencyId;
                await _context.SaveChangesAsync();
            }
        }
    }
}
