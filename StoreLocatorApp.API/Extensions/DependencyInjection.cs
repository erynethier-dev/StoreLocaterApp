using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Application.Interfaces.Integrations;
using StoreLocatorApp.Application.Services;
using StoreLocatorApp.Application.Services.Integrations;
using StoreLocatorApp.Domain.Interfaces;
using StoreLocatorApp.Domain.Interfaces.Integrations;
using StoreLocatorApp.Infrastructure.Repositories;
using StoreLocatorApp.Infrastructure.Repositories.Integrations;

namespace StoreLocatorApp.API.Extensions
{
    public static class DependencyInjection
    {
        public static IServiceCollection AddAppDI(this IServiceCollection services)
        {
            services.AddHttpContextAccessor();
            services.AddSingleton<IServiceScopeFactory>(sp => sp.GetRequiredService<IServiceScopeFactory>());
            services.AddHttpClient();

            services.AddScoped<ILocationService, LocationService>();
            services.AddScoped<ILocationImportService, LocationImportService>();
            services.AddScoped<ILocationExportService, LocationExportService>();
            services.AddScoped<IMapDesignerService, MapDesignerService>();
            services.AddScoped<IAppSettingsService, AppSettingsService>();
            services.AddScoped<IPrismaService, PrismaService>();
            services.AddScoped<IShopService, ShopService>();
            services.AddScoped<IShopContext, ShopContext>();
            services.AddScoped<IGMapService, GMapService>();
            services.AddScoped<IFaireService, FaireService>();
            services.AddScoped<IRetailerService, RetailerService>();
            services.AddScoped<IRetailerLocationImportService, RetailerLocationImportService>();
            services.AddScoped<IFaireSyncService, FaireSyncService>();
            services.AddScoped<IShopifyB2BService, ShopiB2BService>();
            services.AddScoped<IShopifyB2BSyncService, ShopifyB2BSyncService>();
            services.AddScoped<ISubscriptionService, SubscriptionService>();
            services.AddScoped<IWebhookService, WebhookService>();
            services.AddScoped<IKlaviyoService, KlaviyoService>();

            services.AddScoped<ILocationRepository, LocationRepository>();
            services.AddScoped<IMapDesignerRepository, MapDesignerRepository>();
            services.AddScoped<IAppSettingsRepository, AppSettingsRepository>();
            services.AddScoped<IPrismaRepository, PrismaRepository>();
            services.AddScoped<IShopRepository, ShopRepository>();
            services.AddScoped<IGMapRepository, GMapRepository>();
            services.AddScoped<IFaireRepository, FaireRepository>();
            services.AddScoped<IRetailerRepository, RetailerRepository>();
            services.AddScoped<IShopifyB2BRepository, ShopifyB2BRepository>();
            services.AddScoped<ISubscriptionRepository, SubscriptionRepository>();

            return services;
        }
    }
}
