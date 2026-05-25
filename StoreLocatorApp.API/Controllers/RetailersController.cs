using Microsoft.AspNetCore.Mvc;
using StoreLocatorApp.API.Attributes;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Interfaces.Integrations;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Common.Models;
using StoreLocatorApp.Domain.Entities;
using System.Net.Mime;

namespace StoreLocatorApp.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Produces(MediaTypeNames.Application.Json)]
    [Consumes(MediaTypeNames.Application.Json)]
    public class RetailersController : Controller
    {
        private readonly IRetailerService _retailerService;
        public RetailersController(IRetailerService retailerService)
        {
            _retailerService = retailerService;
        }

        /// <summary>
        /// Retrieves All Retailers Locations.
        /// </summary>
        [HttpGet("locations")]
        [RequireFeature(nameof(PlanMaster.RetailerLocations))]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<IActionResult> GetRetailerLocations()
        {
            List<RetailerLocationResponse> locations = await _retailerService.GetRetailerLocationsAsync();
            return Ok(locations);
        }

        /// <summary>
        /// Retrieves Retailers Locations by state.
        /// </summary>
        [HttpGet("locations-by-state")]
        [RequireFeature(nameof(PlanMaster.RetailerLocations))]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<IActionResult> GetRetailerLocationsByState()
        {
            List<RetailerLocationResponse> locations = await _retailerService.GetRetailerLocationsByStateAsync();
            return Ok(locations);
        }

        /// <summary>
        /// Retrieves All Retailers.
        /// </summary>
        /// <returns>A list of retailers.</returns>
        /// <response code="200">Returns the list of retailers.</response>
        [HttpGet]
        [RequireFeature(nameof(PlanMaster.RetailerLocations))]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<ActionResult<RetailerMasterDTO>> GetAllRetailerDetails()
        {
            var retailers = await _retailerService.GetAllRetailersAsync();
            return Ok(retailers);
        }

        /// <summary>
        /// Retrieves existing Retailer Settings.
        /// </summary>
        [HttpGet("{retailerId}")]
        [RequireFeature(nameof(PlanMaster.RetailerLocations))]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<ActionResult<RetailerMasterDTO>> GetExistingRetailerSettings(int retailerId)
        {
            RetailerMasterDTO? retailerMaster = await _retailerService.GetRetailerDetailsAsync(retailerId);
            if (retailerMaster is null)
                return NotFound("Retailer not found");

            RetailerSettings rSettings = await _retailerService.GetRetailerSettingsAsync(retailerId);
            return Ok(rSettings);
        }

        /// <summary>
        /// Create or Update existing Retailer Settings.
        /// </summary>
        [HttpPut("Settings")]
        [RequireFeature(nameof(PlanMaster.RetailerLocations))]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<ActionResult<RetailerMasterDTO>> UpdateExistingRetaileSettings(RetailerSettings retailerSettings)
        {
            RetailerMasterDTO? retailerMaster = await _retailerService.GetRetailerDetailsAsync(retailerSettings.Id);
            if (retailerMaster is null)
                return NotFound("Retailer not found");

            await _retailerService.UpdateExistingRetaileSettingsAsync(retailerSettings);
            return NoContent();
        }


        /// <summary>
        /// Gets a list of RetailerIds currently mapped to the logged-in shop.
        /// </summary>
        /// <returns>A list of mapped retailer IDs.</returns>
        /// <response code="200">Returns the list of retailer IDs.</response>
        [HttpGet("map-to-shop")]
        [RequireFeature(nameof(PlanMaster.RetailerLocations))]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<ActionResult<List<int>>> GetRetailerShopMapping()
        {
            List<int> retailerIds = await _retailerService.GetRetailerShopMappingsAsync();
            return Ok(retailerIds);
        }

        /// <summary>
        /// Updates the mapping between the logged-in shop and the selected retailers.
        /// </summary>
        /// <param name="retailerIds">List of RetailerMasterIds to map with the shop.</param>
        /// <returns>Status of the update operation.</returns>
        /// <response code="200">Mapping updated successfully.</response>
        /// <response code="400">Invalid or empty retailer list provided.</response>
        [HttpPost("map-to-shop")]
        [RequireFeature(nameof(PlanMaster.RetailerLocations))]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<ActionResult> UpdateRetailerShopMapping([FromBody] List<int> retailerIds)
        {
            if (retailerIds == null)
                return BadRequest("No retailer IDs provided for mapping.");

            await _retailerService.UpdateRetailerShopMappingsAsync(retailerIds);

            return Ok("Retailer mappings updated successfully.");
        }
    }
}
