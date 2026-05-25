namespace StoreLocatorApp.Application.Interfaces.Integrations
{
    public interface IShopifyB2BSyncService
    {
        Task SyncOrdersAsync(int shopId, bool isJobCall, DateTime startDate, DateTime? endDate);
    }
}
