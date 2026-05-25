using Microsoft.AspNetCore.Mvc;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Common.Models;
using System.Net.Mime;

namespace StoreLocatorApp.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Produces(MediaTypeNames.Application.Json)]
    [Consumes(MediaTypeNames.Application.Json)]
    public class SubscriptionController : ControllerBase
    {
        private readonly ISubscriptionService _subscriptionService;
        private readonly IConfiguration _configuration;

        public SubscriptionController(ISubscriptionService subscriptionService, IConfiguration configuration)
        {
            _configuration = configuration;
            _subscriptionService = subscriptionService;
        }

        /// <summary>
        /// Returns Shopify Manage plan URL.
        /// </summary>
        /// <returns>Shopify Manage plan URL.</returns>
        /// <response code="200">Returns Shopify Manage plan URL.</response>
        [HttpGet("Plans")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(List<PlanMasterDTO>))]
        public ActionResult<string> GetSubscriptionPlans()
        {
            string managePlanUrl = _subscriptionService.GetManagePlansURL();
            return Ok(new { planURL = managePlanUrl });
        }

        /// <summary>
        /// Retrieves the current subscription details for the shop.
        /// </summary>
        /// <remarks>
        /// Returns the subscription status, plan information.
        /// </remarks>
        [HttpGet]
        public async Task<ActionResult<ShopSubscriptionDTO>> GetSubscriptionDetails()
        {
            ShopSubscriptionDTO? currentSub = await _subscriptionService.GetSubscriptionDetailsAsync();

            if (currentSub == null)
                return NotFound("No active subscription found for this shop.");

            return Ok(currentSub);
        }

        /// <summary>
        /// Sets the current subscription plan for the shop. Only allowed in non-production environments.
        /// </summary>
        /// <remarks>
        /// Returns the updated subscription status, plan information.
        /// </remarks>
        [HttpPost("{PlanId}")]
        public async Task<ActionResult<ShopSubscriptionDTO>> UpdateSubscriptionDetails(int PlanId)
        {
            //Only allowed in staging environment
            List<ShopifyAppDetail> appDetails = _configuration.GetSection("Shopify:AppDetails").Get<List<ShopifyAppDetail>>()!;
            bool isProdEnv = _configuration.GetValue<bool>("isProduction")!;
            if (!isProdEnv)
                await _subscriptionService.SetSubscriptionDetailsAsync(PlanId);

            return await GetSubscriptionDetails();
        }
    }
}
