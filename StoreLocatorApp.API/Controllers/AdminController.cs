using Microsoft.AspNetCore.Mvc;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Application.Interfaces.Integrations;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Domain.Entities;

namespace StoreLocatorApp.API.Controllers
{
    [ApiController]
    [Route("sl-b3ckd00r/[controller]")]
    [ApiExplorerSettings(IgnoreApi = true)] // hides from Swagger
    public class AdminController : ControllerBase
    {
        private readonly IRetailerService _retailerService;
        private readonly IRetailerLocationImportService _retailerLocationImportService;
        private readonly ISubscriptionService _subscriptionService;
        private readonly IConfiguration _configuration;
        private readonly IShopService _shopService;
        private readonly IPrismaService _prismaService;
        private readonly IWebhookService _webhookService;
        public AdminController(
            IRetailerService retailerService,
            IRetailerLocationImportService retailerLocationImportService,
            ISubscriptionService subscriptionService,
            IConfiguration configuration,
            IShopService shopService,
            IPrismaService prismaService,
            IWebhookService webhookService)
        {
            _retailerService = retailerService;
            _retailerLocationImportService = retailerLocationImportService;
            _configuration = configuration;
            _subscriptionService = subscriptionService;
            _shopService = shopService;
            _prismaService = prismaService;
            _webhookService = webhookService;
        }

        /// <summary>
        /// Retrieves All Retailers.
        /// </summary>
        /// <returns>A list of retailers.</returns>
        /// <response code="200">Returns the list of retailers.</response>
        [HttpGet("AllRetailers")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<ActionResult<RetailerMasterDTO>> GetAllRetailerDetails()
        {
            var retailers = await _retailerService.GetAllRetailersAsync();
            return Ok(retailers);
        }

        /// <summary>
        /// Creates a new retailer.
        /// </summary>
        /// <param name="retailer">Retailer details.</param>
        /// <returns>The created retiler.</returns>
        /// <response code="201">Retailer created successfully.</response>
        /// <response code="400">If the logo is invalid.</response>
        /// <response code="400">If the retailer is already exists.</response>
        [HttpPost("Retailer")]
        [ProducesResponseType(StatusCodes.Status201Created, Type = typeof(RetailerMasterDTO))]
        [Consumes("multipart/form-data")]
        public async Task<ActionResult<RetailerMasterDTO>> CreateRetailer([FromForm] RetailerMasterRequest retailer)
        {
            if (!IsValidImage(retailer.Logo))
                return BadRequest("Invalid file type. Only image files are allowed.");

            var existingRetailer = await _retailerService.GetRetailerDetailsAsync(retailer.Name);
            if (existingRetailer is not null)
                return BadRequest(retailer.Name + " retailer is already exists");

            var newRetailer = await _retailerService.CreateRetailerAsync(retailer);
            return CreatedAtAction(nameof(GetAllRetailerDetails), newRetailer);
        }

        /// <summary>
        /// Update existing retailer.
        /// </summary>
        /// <param name="retailer">Retailer details.</param>
        /// <returns>The updated retiler.</returns>
        /// <response code="200">Retailer updated successfully.</response>
        /// <response code="400">If the logo is invalid.</response>
        /// <response code="400">If the retailer is not found.</response>
        [HttpPut("Retailer")]
        [ProducesResponseType(StatusCodes.Status201Created, Type = typeof(RetailerMasterDTO))]
        [Consumes("multipart/form-data")]
        public async Task<ActionResult<RetailerMasterDTO>> UpdateRetailer([FromForm] RetailerMasterRequest retailer)
        {
            if (!IsValidImage(retailer.Logo))
                return BadRequest("Invalid file type. Only image files are allowed.");

            var existingRetailer = await _retailerService.GetRetailerDetailsAsync(retailer.Id);
            if (existingRetailer is null)
                return BadRequest("Retailer not found");

            if (!existingRetailer.Name.Equals(retailer.Name, StringComparison.OrdinalIgnoreCase))
            {
                var exRetailer = await _retailerService.GetRetailerDetailsAsync(retailer.Name);
                if (exRetailer is not null)
                    return BadRequest(retailer.Name + " retailer is already exists");
            }

            var updatedRetailer = await _retailerService.UpdateRetailerAsync(retailer, existingRetailer.logo);
            return Ok(updatedRetailer);
        }

        /// <summary>
        /// Imports retailer locations from a CSV file.
        /// </summary>
        /// <param name="request">
        /// The CSV file containing retailer location data to import and The name of the retailer to associate imported locations with.
        /// </param>
        /// <returns>
        /// Returns:
        /// - 200 OK with import result (success count and errors) if the import succeeds.
        /// - 400 Bad Request if the file is invalid or retailer name is missing.
        /// - 404 Not Found if the specified retailer does not exist.
        /// - 500 Internal Server Error if an unexpected error occurs during import.
        /// </returns>
        /// <remarks>
        /// Expected CSV Columns:
        /// Address, City, State, Zip, Phone, Map URL, Store Link, [Sunday Hours]...[Saturday Hours]
        /// </remarks>
        [HttpPost("import-retailer-locations")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status500InternalServerError)]
        [RequestSizeLimit(50 * 1024 * 1024)]                                     // 50 MB overall
        [RequestFormLimits(MultipartBodyLengthLimit = 50 * 1024 * 1024)]         // 50 MB per section
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> ImportRetailerLocations([FromForm] ImportRetailerLocationsRequest request)
        {
            if (request.File == null || request.File.Length == 0)
                return BadRequest("File is empty or null.");

            var permittedExtensions = new[] { ".csv" };
            var ext = Path.GetExtension(request.File.FileName).ToLowerInvariant();

            if (string.IsNullOrEmpty(ext) || !permittedExtensions.Contains(ext))
                return BadRequest("Invalid file type. Only .csv files are allowed.");

            if (request.RetailerId <= 0)
                return BadRequest("Retailer Name is missing");

            RetailerMasterDTO? retailerMaster = await _retailerService.GetRetailerDetailsAsync(request.RetailerId);
            if (retailerMaster is null)
                return NotFound("Retailer is not found");

            LocationImportResult result = await _retailerLocationImportService.ImportRetailerLocationsAsync(request.File, retailerMaster);

            return Ok(new
            {
                message = $"{result.SuccessCount} locations imported successfully.",
                errors = result.Errors
            });
        }

        /// <summary>
        /// Retrieves all subscription plans.
        /// </summary>
        /// <returns>A list of subscription plans.</returns>
        /// <response code="200">Returns the list of subscription plans.</response>
        [HttpGet("Plans")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(List<PlanMasterDTO>))]
        public async Task<ActionResult<List<PlanMasterDTO>>> GetSubscriptionPlans()
        {
            List<PlanMasterDTO> plans = await _subscriptionService.GetPlansAsync();
            return Ok(plans);
        }

        /// <summary>
        /// Create a new subscription plan.
        /// </summary>
        [HttpPost("Plans")]
        public async Task<ActionResult<PlanMasterDTO>> CreateSubscriptionPlan(PlanMasterDTO model)
        {
            PlanMasterDTO? existingPlan = await _subscriptionService.GetPlanByNameAsync(model.PlanName);
            if (existingPlan is not null)
                return BadRequest("Plan with name " + model.PlanName + " already exists.");

            PlanMasterDTO plan = await _subscriptionService.CreatePlanAsync(model);
            return Ok(plan);
        }

        /// <summary>
        /// Update an existing subscription plan.
        /// </summary>
        [HttpPut("Plans")]
        public async Task<ActionResult<PlanMasterDTO>> UpdateSubscriptionPlan(PlanMasterDTO model)
        {
            PlanMasterDTO? existingPlan = await _subscriptionService.GetPlanByIdAsync(model.Id);
            if (existingPlan is null)
                return BadRequest("Plan with ID " + model.Id + " does not exist.");

            PlanMasterDTO plan = await _subscriptionService.UpdatePlanAsync(model);
            return Ok(plan);
        }

        /// <summary>
        /// Get shop details by shop name.
        /// </summary>
        /// <param name="shopName"></param>
        /// <returns></returns>
        [HttpGet("GetShopDetails")]
        public async Task<ActionResult<ShopDTO>> GetShopDetails([FromQuery] string shopName)
        {
            ShopDTO? shop = await _shopService.GetShopAsync(shopName);
            if (shop is null)
                return NotFound("Shop not found.");
            return Ok(shop);
        }

        /// <summary>
        /// Get prisma shop details by shop name.
        /// </summary>
        /// <param name="shopName"></param>
        /// <returns></returns>
        [HttpGet("GetPrismaShop")]
        public async Task<ActionResult<ShopSession>> GetPrismaShopDetails([FromQuery] string shopName)
        {
            ShopSession? shop = await _prismaService.GetPrismaShopAsync(shopName);
            if (shop is null)
                return NotFound("Shop not found.");
            return Ok(shop);
        }

        /// <summary>
        /// Provides the trial subscription for a shop.
        /// </summary>
        /// <param name="trialSubscription"></param>
        /// <returns></returns>
        [HttpPost("AccessTrialSubscription")]
        public async Task<IActionResult> AccessTrialSubscription([FromBody] TrialSubscriptionDTO trialSubscription)
        {
            TrialSubscriptionDTO subscription = await _subscriptionService.AccessTrialSubscriptionAsync(trialSubscription);
            return Ok(subscription);
        }

        /// <summary>
        /// Revokes the trial subscription for a shop.
        /// </summary>
        /// <returns></returns>
        [HttpPost("RevokeTrialSubscription")]
        public async Task<IActionResult> RevokeTrialSubscription([FromBody] RevokeTrialSubscriptionDTO revokeTrialSubscription)
        {
            bool success = await _subscriptionService.RevokeTrialSubscriptionAsync(revokeTrialSubscription.ShopId);
            return Ok(new { success });
        }

        /// <summary>
        /// Register webhooks
        /// </summary>
        /// <param name="webhookRequest"></param>
        /// <returns></returns>
        [HttpPost("RegisterWebhooks")]
        public async Task<IActionResult> RegisterWebhooks(ShopDTO webhookRequest)
        {
            await _webhookService.CreateWebhookAsync("APP_SUBSCRIPTIONS_UPDATE", "/api/Webhooks/subscription/update", webhookRequest.ShopName, webhookRequest.AccessToken);
            await _webhookService.CreateWebhookAsync("APP_UNINSTALLED", "/api/Webhooks/app/uninstall", webhookRequest.ShopName, webhookRequest.AccessToken);

            return Ok(new { success = true });
        }

        /// <summary>
        /// Update Shopify ShopId
        /// </summary>
        /// <returns></returns>

        [HttpPost("Update-Shopify-ShopId")]
        public async Task<IActionResult> UpdateShopifyShopId()
        {
            string response = await _shopService.UpdateShopifyShopId();
            return Ok(new { message = response });
        }

        private bool IsValidImage(IFormFile? file)
        {
            bool isvalid = true;
            if (file != null && file.Length > 0)
            {
                // Validate content type and extension
                var permittedExtensions = _configuration.GetSection("ImageUpload:AllowedExtensions").Get<string[]>()!;
                var permittedMimeTypes = _configuration.GetSection("ImageUpload:AllowedMimeTypes").Get<string[]>()!;
                var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
                if (!permittedExtensions.Contains(extension) || !permittedMimeTypes.Contains(file.ContentType))
                    isvalid = false;
            }
            return isvalid;
        }
    }
}
