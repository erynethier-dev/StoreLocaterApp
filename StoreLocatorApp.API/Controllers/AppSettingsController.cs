using Microsoft.AspNetCore.Mvc;
using StoreLocatorApp.API.Attributes;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Domain.Entities;
using System.Net.Mime;

namespace StoreLocatorApp.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Produces(MediaTypeNames.Application.Json)]
    [Consumes(MediaTypeNames.Application.Json)]
    public class AppSettingsController : ControllerBase
    {
        private readonly IAppSettingsService _service;

        public AppSettingsController(IAppSettingsService service)
        {
            _service = service;
        }

        /// <summary>
        /// Retrieves all app settings for the given shop.
        /// </summary>
        /// <returns>App settings.</returns>
        [HttpGet]
        [ProducesResponseType(typeof(SettingsDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<SettingsDTO>> GetAppSettings()
        {
            var result = await _service.GetAppSettingsAsync();
            if (result is null)
                return NotFound("App settings not found.");

            return Ok(result);
        }

        /// <summary>
        /// Updates the App Settings.
        /// </summary>
        /// <param name="settings">The <see cref="SettingsDTO"/> object containing the updated settings.</param>
        /// <returns>
        /// Returns the updated <see cref="SettingsDTO"/> if the update is successful.
        /// Returns <see cref="NotFoundResult"/> if the settings were not found.
        /// Returns <see cref="BadRequestResult"/> if the input is invalid.
        /// </returns>
        /// <response code="200">Returns the updated settings.</response>
        /// <response code="400">If the request body is invalid.</response>
        /// <response code="404">If the current app settings could not be found.</response>
        [HttpPut]
        [ProducesResponseType(typeof(SettingsDTO), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<SettingsDTO>> UpdateAppSettings([FromBody] SettingsDTO settings)
        {
            var result = await _service.GetAppSettingsAsync();
            if (result is null)
                return NotFound("App settings not found.");

            var updatedSettings = await _service.UpdateAppSettingsAsync(settings);
            return Ok(updatedSettings);
        }

        /// <summary>
        /// Retrieves all search filters.
        /// </summary>
        /// <returns>A list of search filters.</returns>
        /// <response code="200">Returns the list of search filters.</response>
        [HttpGet("SearchFilters")]
        [RequireFeature(nameof(PlanMaster.SearchFilters))]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(IEnumerable<SearchFilterDTO>))]
        public async Task<ActionResult<List<SearchFilterDTO>>> GetSearchFilters()
        {
            var searchFilters = await _service.GetSearchFiltersAsync();
            return Ok(searchFilters);
        }

        /// <summary>
        /// Creates a new search filter.
        /// </summary>
        /// <param name="searchFilter">The search filter data to create.</param>
        /// <returns>The created search filter.</returns>
        [HttpPost("SearchFilters")]
        [RequireFeature(nameof(PlanMaster.SearchFilters))]
        [ProducesResponseType(typeof(SearchFilterDTO), StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> CreateSearchFilter([FromBody] SearchFilterDTO searchFilter)
        {
            var created = await _service.CreateSearchFilterAsync(searchFilter);
            return CreatedAtAction(nameof(GetAppSettings), created);
        }

        /// <summary>
        /// Updates an existing search filter.
        /// </summary>
        /// <param name="dto">The search filter data to update.</param>
        [HttpPut("SearchFilters")]
        [RequireFeature(nameof(PlanMaster.SearchFilters))]
        [ProducesResponseType(typeof(SearchFilterDTO), StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<SearchFilterDTO>> UpdateSearchFilter([FromBody] SearchFilterDTO dto)
        {
            if (string.IsNullOrEmpty(dto.Tag))
                return BadRequest("SearchFilter/Tag is required.");

            var searchFilter = await _service.GetSearchFilterByIdAsync(dto.Id);
            if (searchFilter is null)
                return NotFound("Search filter not found.");

            var result = await _service.UpdateSearchFilterAsync(dto);
            return Ok(result);
        }

        /// <summary>
        /// Deletes a search filter by ID.
        /// </summary>
        /// <param name="id">The ID of the search filter to delete.</param>
        [HttpDelete("SearchFilters")]
        [RequireFeature(nameof(PlanMaster.SearchFilters))]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> DeleteSearchFilter([FromQuery] int id)
        {
            var searchFilter = await _service.GetSearchFilterByIdAsync(id);
            if (searchFilter is null)
                return NotFound("Search filter not found.");

            await _service.DeleteSearchFilterAsync(id);
            return NoContent();
        }
    }
}
