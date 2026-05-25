using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.SignalR;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Helper;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Domain.Entities;
using System.Numerics;
using System.Reflection;

namespace StoreLocatorApp.API.Attributes
{
    [AttributeUsage(AttributeTargets.Method, AllowMultiple = true)]
    public class RequireFeatureAttribute : Attribute, IAsyncActionFilter
    {
        private readonly string _featureName;
        public RequireFeatureAttribute(string featureName)
            => _featureName = featureName;

        public async Task OnActionExecutionAsync(
            ActionExecutingContext context,
            ActionExecutionDelegate next)
        {
            var subscriptionService = context.HttpContext.RequestServices.GetRequiredService<ISubscriptionService>();
            ShopSubscriptionDTO? currentSub = await subscriptionService.GetSubscriptionDetailsAsync();

            if (!SubscriptionValidator.IsValid(currentSub))
            {
                context.Result = new StatusCodeResult(StatusCodes.Status403Forbidden);
                return;
            }

            var prop = typeof(PlanMasterDTO).GetProperty(_featureName, BindingFlags.Public | BindingFlags.Instance);
            if (prop == null || prop.PropertyType != typeof(bool))
            {
                context.Result = new BadRequestObjectResult(new { error = "Unknown feature" });
                return;
            }

            bool allowed = Convert.ToBoolean(prop.GetValue(currentSub!.Plan));
            if (!allowed)
            {
                context.Result = new StatusCodeResult(StatusCodes.Status403Forbidden);
                return;
            }
            await next();
        }
    }
}
