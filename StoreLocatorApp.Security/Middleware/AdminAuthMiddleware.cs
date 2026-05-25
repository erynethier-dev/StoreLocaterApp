using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Serilog;
using System.Security.Cryptography;
using System.Text;

namespace StoreLocatorApp.Security.Middleware
{
    public class AdminAuthMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly IConfiguration _config;

        public AdminAuthMiddleware(RequestDelegate next, IConfiguration config)
        {
            _next = next;
            _config = config;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            try
            {
                var request = context.Request;

                var accessKey = context.Request.Headers["X-Admin-AccessKey"].FirstOrDefault();
                var timestamp = context.Request.Headers["X-Admin-Timestamp"].FirstOrDefault();
                var signature = context.Request.Headers["X-Admin-Signature"].FirstOrDefault();

                var configAccessKey = _config["Admin:AccessKey"];
                var secretKey = _config["Admin:SecretKey"];

                if (accessKey != configAccessKey || !long.TryParse(timestamp, out var ts))
                {
                    context.Response.StatusCode = 400;
                    await context.Response.WriteAsync("Unauthorize request.");
                    return;
                }

                var currentTs = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
                if (Math.Abs(currentTs - ts) > 60) // 1 mins
                {
                    context.Response.StatusCode = 400;
                    await context.Response.WriteAsync("Request expired.");
                    return;
                }

                var raw = $"{context.Request.Method}:{context.Request.Path}:{timestamp}";
                var computedHash = Convert.ToHexString(
                    new HMACSHA256(Encoding.UTF8.GetBytes(secretKey)).ComputeHash(Encoding.UTF8.GetBytes(raw))
                );

                if (!string.Equals(signature, computedHash, StringComparison.OrdinalIgnoreCase))
                {
                    context.Response.StatusCode = 400;
                    await context.Response.WriteAsync("Unauthorize request.");
                    return;
                }

                await _next(context);
            }
            catch (Exception ex)
            {
                Log.Error(ex, "Error occured during request validation.");
                throw;
            }
            
        }
       
    }
}
