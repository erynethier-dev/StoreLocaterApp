using Microsoft.AspNetCore.Mvc;
using StoreLocatorApp.Application.DTOs;
using StoreLocatorApp.Application.Interfaces;
using System.Net.Mime;

namespace StoreLocatorApp.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Produces(MediaTypeNames.Application.Json)]
    [Consumes(MediaTypeNames.Application.Json)]
    public class MapDesignerController : ControllerBase
    {
        private readonly IMapDesignerService _mapDesignerService;

        public MapDesignerController(IMapDesignerService mapDesignerService)
        {
            _mapDesignerService = mapDesignerService;
        }

        /// <summary>
        /// Retrieves the map designer settings for a given shop.
        /// </summary>
        /// <returns>The map designer settings.</returns>
        /// <response code="200">Returns the map designer settings</response>
        /// <response code="400">If the shop name is missing</response>
        /// <response code="404">If no map designer settings were found for the shop</response>
        [HttpGet]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(MapDesignerDTO))]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<MapDesignerDTO>> GetMapDesigner()
        {
            var mapDesigner = await _mapDesignerService.GetMapDesignerAsync();
            return mapDesigner is not null ? Ok(mapDesigner) : NotFound("Map designer not found.");
        }

        /// <summary>
        /// Updates the map designer settings for a given shop.
        /// </summary>
        /// <param name="model">The updated map designer settings.</param>
        /// <returns>The updated map designer settings.</returns>
        /// <response code="200">Returns the updated map designer settings</response>
        /// <response code="400">If the request is invalid or shop name is missing</response>
        /// <response code="404">If the shop or map designer entry is not found</response>
        [HttpPut]
        [ProducesResponseType(StatusCodes.Status200OK, Type = typeof(MapDesignerDTO))]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<MapDesignerDTO>> UpdateMapDesigner([FromBody] MapDesignerDTO model)
        {
            var mapDesigner = await _mapDesignerService.GetMapDesignerAsync();
            if (mapDesigner is null)
                return NotFound("Failed to update map designer.");

            var result = await _mapDesignerService.UpdateMapDesignerAsync(model);
            return Ok(result);
        }
    }
}
