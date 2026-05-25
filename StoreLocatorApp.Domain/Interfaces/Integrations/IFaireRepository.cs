using StoreLocatorApp.Domain.Entities;

namespace StoreLocatorApp.Domain.Interfaces.Integrations
{
    public interface IFaireRepository
    {
        Task<Faire?> GetFaireDetailsAsync(int shopId);
        Task<Faire> SaveFaireDetailsAsync(Faire faire);
        Task SyncLocationAsync(Location location);
        Task UpdateSyncDateAsync(int faireId);
        Task<bool> RevokeAccessTokenAsync(int shopId);
        Task UpdateSyncPreferenceAsync(int shopId, string syncType, int? frequencyId);
    }
}
