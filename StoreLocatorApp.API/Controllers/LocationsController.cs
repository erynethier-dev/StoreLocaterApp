using Microsoft.AspNetCore.Mvc;
using Serilog;
using StoreLocatorApp.API.Attributes;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Helper;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Application.Models;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Domain.Entities;
using System.Net.Mime;

namespace StoreLocatorApp.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Produces(MediaTypeNames.Application.Json)]
    [Consumes(MediaTypeNames.Application.Json)]
    public class LocationsController : ControllerBase
    {
        private readonly ILocationService _locationService;
        private readonly ILocationImportService _locationImportService;
        private readonly ILocationExportService _locationExportService;

        public LocationsController(ILocationService locationService, ILocationImportService locationImportService, ILocationExportService locationExportService)
        {
            _locationService = locationService;
            _locationImportService = locationImportService;
            _locationExportService = locationExportService;
        }

        /// <summary>
        /// Retrieves all locations.
        /// </summary>
        /// <returns>A list of locations.</returns>
        /// <response code="200">Returns the list of locations.</response>
        [HttpGet]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(IEnumerable<LocationResponse>))]
        public async Task<ActionResult<IEnumerable<LocationResponse>>> GetLocations()
        {
            List<LocationResponse> locations = await _locationService.GetAllLocationsAsync();
            return Ok(locations);
        }

        /// <summary>
        /// Retrieves a location by ID.
        /// </summary>
        /// <param name="id">The location ID.</param>
        /// <returns>The requested location.</returns>
        /// <response code="200">Returns the location.</response>
        /// <response code="404">If the location is not found.</response>
        [HttpGet("{id}")]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(LocationDTO))]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<LocationDTO>> GetLocationById(int id)
        {
            if (id == 0)
                return BadRequest("Location ID cannot be zero.");

            var location = await _locationService.GetLocationByIdAsync(id);
            if (location is null)
                return NotFound($"Location not found.");
            else if (!string.IsNullOrEmpty(location.Source) && location.Source.ToLower() == Constants.RETAILER.ToLower())
                return NotFound($"Location not found.");
            return Ok(location);
        }

        /// <summary>
        /// Creates a new location.
        /// </summary>
        /// <param name="locationDTO">Location details.</param>
        /// <returns>The created location.</returns>
        /// <response code="201">Location created successfully.</response>
        /// <response code="400">If the request is invalid.</response>
        [HttpPost]
        [ProducesResponseType(StatusCodes.Status201Created, Type = typeof(LocationDTO))]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<LocationDTO>> CreateLocation([FromBody] LocationDTO locationDTO)
        {
            var createdLocation = await _locationService.CreateLocationAsync(locationDTO);
            return CreatedAtAction(nameof(GetLocationById), new { id = createdLocation.Id }, createdLocation);
        }

        /// <summary>
        /// Updates an existing location.
        /// </summary>
        /// <param name="locationDTO">Updated location details.</param>
        /// <returns>The updated location.</returns>
        /// <response code="200">Location updated successfully.</response>
        /// <response code="404">If the location is not found.</response>
        [HttpPut]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(LocationDTO))]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<LocationDTO>> UpdateLocation([FromBody] LocationDTO locationDTO)
        {
            if (locationDTO.Source.ToLower() == Constants.RETAILER.ToLower())
            {
                return BadRequest(locationDTO.Source + " Location update is not allowed");
            }

            var location = await _locationService.GetLocationByIdAsync(locationDTO.Id);
            if (location is null)
                return NotFound("Location not found.");

            var updatedLocation = await _locationService.UpdateLocationAsync(locationDTO);
            return Ok(updatedLocation);
        }

        /// <summary>
        /// Deletes an existing location by ID.
        /// </summary>
        /// <param name="id">The unique identifier of the location to delete.</param>
        /// <returns>
        /// Returns <see cref="NoContentResult"/> if the location is successfully deleted.  
        /// Returns <see cref="NotFoundResult"/> if the location does not exist.
        /// </returns>
        /// <response code="204">Location deleted successfully.</response>
        /// <response code="404">Location not found.</response>
        [HttpDelete("{id}")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> DeleteLocation(int id)
        {
            if (id == 0)
                return BadRequest("Location ID cannot be zero.");

            var location = await _locationService.GetLocationByIdAsync(id);
            if (location is null)
            {
                return NotFound("Location not found.");
            }
            else if (!string.IsNullOrEmpty(location.Source) && location.Source.ToLower() == Constants.RETAILER.ToLower())
            {
                return BadRequest(location.Source + " Location delete is not allowed");
            }

            await _locationService.DeleteLocationAsync(id);
            return NoContent();
        }

        /// <summary>
        /// Imports location data from a CSV file.
        /// </summary>
        /// <param name="file">CSV file containing location data.</param>
        /// <returns>Result of the import operation.</returns>
        [HttpPost("Import")]
        [RequireFeature(nameof(PlanMaster.BulkImport))]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status500InternalServerError)]
        [Consumes("multipart/form-data")]
        public async Task<IActionResult> ImportLocations(IFormFile file)
        {
            if (file == null || file.Length == 0)
                return BadRequest("File is empty or null.");

            var permittedExtensions = new[] { ".csv" };
            var ext = Path.GetExtension(file.FileName).ToLowerInvariant();

            if (string.IsNullOrEmpty(ext) || !permittedExtensions.Contains(ext))
                return BadRequest("Invalid file type. Only .csv files are allowed.");

            var result = await _locationImportService.ImportLocationsAsync(file);

            return Ok(new
            {
                message = $"{result.SuccessCount} locations imported successfully.",
                errors = result.Errors
            });
        }

        /// <summary>
        /// Export selected locations as a CSV file.
        /// </summary>
        /// <param name="locationIds">List of location IDs to export</param>
        /// <returns>CSV file of selected locations</returns>
        [HttpPost("Export")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status500InternalServerError)]
        public async Task<IActionResult> ExportLocations([FromBody] List<int> locationIds)
        {
            if (locationIds == null || !locationIds.Any())
                return BadRequest("No location IDs provided for export.");

            try
            {
                var content = await _locationExportService.ExportLocationsToCsvAsync(locationIds);
                var fileName = $"locations_{DateTime.UtcNow:yyyyMMdd_HHmmss}.csv";
                return File(content, "text/csv", fileName);
            }
            catch (Exception ex)
            {
                Log.Error(ex, $"Error occurred while exporting locations for shop id {HttpContext?.Items["shopId"]}");
                return StatusCode(StatusCodes.Status500InternalServerError, new
                {
                    Message = "An error occurred while exporting locations.",
                    Details = ex.Message
                });
            }
        }

        /// <summary>
        /// Retrieves location insights based on the provided time range.
        /// </summary>
        /// <param name="range">The time range for insights: 'd' (day), 'w' (week), 'm' (month), or 'y' (year).</param>
        /// <returns>Location insights for the specified shop and time range.</returns>
        [HttpGet("GetInsights")]
        public async Task<ActionResult<LocationInsights>> GetInsights([FromQuery] char range)
        {
            if( range != 'd' && range != 'w' && range != 'm' && range != 'y')
                return BadRequest("Invalid range..");

            LocationInsights insights = await _locationService.GetInsightsAsync(range);
            return Ok(insights);
        }

        /// <summary>
        /// Increment the click count for the given shop.
        /// </summary>
        /// <returns>{ success: true } on success, { success: false } on failure.</returns>
        [HttpPut("SetInsights/clicks")]
        public async Task<IActionResult> IncrementClicks()
        {
            bool success = await _locationService.IncrementClicksAsync();
            return Ok(new { success });
        }

        /// <summary>
        /// Increase the 'pageViews' count by one for the given shop.
        /// </summary>
        /// <returns>{ success: true } if successful, otherwise { success: false }.</returns>
        [HttpPut("SetInsights/PageViews")]
        public async Task<IActionResult> IncrementPageViews()
        {
            bool success = await _locationService.IncrementPageViewsAsync();
            return Ok(new { success });
        }
    }
}
