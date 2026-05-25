using Hangfire;
using Serilog;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Application.Interfaces.Integrations;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Domain.Interfaces;
using StoreLocatorApp.Domain.Interfaces.Integrations;

namespace StoreLocatorApp.Application.Services.Integrations
{
    public class ShopiB2BService : IShopifyB2BService
    {
        private readonly IShopifyB2BRepository _repository;
        private readonly IAppSettingsRepository _appSettingsRepository;
        private readonly int shopId = 0;
        private readonly string shopName = string.Empty;
        public ShopiB2BService(IShopifyB2BRepository respository, IShopContext shopContext, IAppSettingsRepository appSettingsRepository)
        {
            _repository = respository;
            shopId = shopContext.GetShopId();
            shopName = shopContext.GetShopName();
            _appSettingsRepository = appSettingsRepository;
        }

        public async Task<ShopifyB2BDTO?> GetShopifyB2BDetailsAsync()
        {
            ShopifyB2B? shopifyB2B = await _repository.GetShopifyB2BDetailsAsync(shopId);
            return shopifyB2B is not null ? MapToShopifyB2BDTO(shopifyB2B) : null;
        }

        public async Task<ShopifyB2BDTO> IntegrateShopifyB2BAsync(ShopifyB2BDTO shopifyB2BDTO)
        {
            shopifyB2BDTO.SyncType = Constants.SYNC_MANUALLY;
            ShopifyB2B shopifyB2B = await _repository.IntegrateShopifyB2BAsync(MapToShopifyB2BEntity(shopifyB2BDTO, shopId));

            //start background process to fetch last 90 days order details
            DateTime startDate = DateTime.UtcNow.AddDays(-90);
            BackgroundJob.Enqueue<IShopifyB2BSyncService>(s => s.SyncOrdersAsync(shopId, false, startDate, null));

            return MapToShopifyB2BDTO(shopifyB2B);
        }

        public async Task<ShopifyB2BDTO> UpdateShopifyB2BAsync(ShopifyB2BDTO shopifyB2BDTO)
        {
            ShopifyB2B shopifyB2B = await _repository.UpdateShopifyB2BAsync(MapToShopifyB2BEntity(shopifyB2BDTO, shopId));

            string rid = HangfireJobHelper.GetShopifyB2BJobRecurringId(shopName);
            try
            {
                if (string.Equals(shopifyB2B.SyncType, Constants.SYNC_AUTOMATICALLY, StringComparison.InvariantCultureIgnoreCase))
                {
                    SyncFrequencyMaster? frequency = await _appSettingsRepository.GetSyncFrequencyAsync(shopifyB2B.SyncFrequencyMasterId ?? 0);
                    if (frequency is null)
                    {
                        Log.Warning($"No sync frequency found for {shopId} (rid {rid})");
                    }
                    else
                    {
                        DateTime startDate = DateTime.UtcNow.AddDays(-90);
                        RecurringJob.AddOrUpdate<IShopifyB2BSyncService>(
                           recurringJobId: rid,
                           methodCall: s => s.SyncOrdersAsync(shopId, true, startDate, null),
                           cronExpression: frequency.CronSetting
                        );
                    }
                }
                else
                {
                    RecurringJob.RemoveIfExists(rid);
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, $"Failed AddOrUpdateRecurringJob for shopId {shopId} (rid {rid})");
            }

            return MapToShopifyB2BDTO(shopifyB2B);
        }

        public async Task<(bool success, string errorMessage)> RevokeShopifyB2BAccessAsync()
        {
            (bool success, string errorMessage) = await _repository.RevokeShopifyB2BAccessAsync(shopId);

            if (success)
            {
                RecurringJob.RemoveIfExists(HangfireJobHelper.GetShopifyB2BJobRecurringId(shopName));
            }
            return (success, errorMessage);
        }

        private ShopifyB2BDTO MapToShopifyB2BDTO(ShopifyB2B entity)
        {
            return new ShopifyB2BDTO
            {
                IsSameB2BStore = entity.IsSameB2BStore,
                B2BStoreUrl = entity.B2BStoreUrl,
                AccessToken = entity.AccessToken,
                LastSynced = entity.LastSynced,
                SyncType = entity.SyncType,
                FrequencyId = entity.SyncFrequencyMasterId
            };
        }

        private ShopifyB2B MapToShopifyB2BEntity(ShopifyB2BDTO dto, int shopId)
        {
            return new ShopifyB2B
            {
                ShopId = shopId,
                IsSameB2BStore = dto.IsSameB2BStore,
                B2BStoreUrl = dto.B2BStoreUrl,
                AccessToken = dto.AccessToken,
                SyncType = dto.SyncType!,
                SyncFrequencyMasterId = dto.FrequencyId
            };
        }
    }
}
