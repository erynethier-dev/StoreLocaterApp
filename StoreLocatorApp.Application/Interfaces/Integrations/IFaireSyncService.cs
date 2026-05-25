namespace StoreLocatorApp.Application.Interfaces.Integrations
{
    public interface IFaireSyncService
    {
        Task SyncOrdersAsync(int shopId, bool isJobCall, DateTime startDate, DateTime? endDate);
    }
}
