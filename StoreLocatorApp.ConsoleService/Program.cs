using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using StoreLocatorApp.ConsoleService;
using StoreLocatorApp.Infrastructure.Data;
using Microsoft.Extensions.Logging;

var builder = new ConfigurationBuilder()
          .SetBasePath(Path.Combine(AppContext.BaseDirectory))
          .AddJsonFile("appsettings.json", optional: true);

var Configuration = builder.Build();

var connectionString = Configuration.GetConnectionString("DefaultConnection");

using IHost host = Host.CreateDefaultBuilder(args)
     .ConfigureLogging(logging =>
     {
         logging.ClearProviders();
     })
    .ConfigureServices((_, services) =>
        services
        .AddSingleton<OperationService>()
        .AddDbContext<SLContext>(options => options.UseSqlServer(connectionString))
        .AddHttpClient()
        )
    .Build();

MyService(host.Services);


static void MyService(IServiceProvider services)
{
    OperationService operation = services.GetRequiredService<OperationService>();

    operation.AddLocationDirections().Wait();

    Console.WriteLine("Completed the operation. Press any key to exit...");
    Console.ReadKey();
}