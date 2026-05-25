using Microsoft.AspNetCore.Http.Json;
using Microsoft.AspNetCore.Mvc;
using StoreLocatorApp.Application.Interfaces;
using StoreLocatorApp.Application.Interfaces.Integrations;
using StoreLocatorApp.Domain.Interfaces;
using System.Text.Json;
using System.Text;

namespace StoreLocatorApp.API.Controllers
{
    [ApiController]
    [Route("external-api")]
    [ApiExplorerSettings(IgnoreApi = true)] // hides from Swagger
    public class ExternalAPIController : ControllerBase
    {
        private readonly IFaireService _faireService;
        public ExternalAPIController(IFaireService faireService)
        {
            _faireService = faireService;
        }

        /* 
         * Keep in mind that the *authorization code expires within 10 minutes. 
         * If you do not exchange it for the token within the allotted time, you will need to start the flow over again.
         */
        /// <summary>
        /// Callback endpoint for Faire OAuth authorization.
        /// </summary>
        /// <param name="authorization_code">The authorization code returned by Faire.</param>
        /// <param name="state">The state parameter returned by Faire, used for validation.</param>
        /// <returns>
        /// Redirects to the appropriate page after successfully validating the state and retrieving an access token.
        /// </returns>
        /// <response code="302">Redirects after successful token exchange</response>
        /// <response code="400">Returns if the state is invalid or missing parameters</response>
        [HttpGet("faire/callback")]
        public async Task<IActionResult> FaireCallback([FromQuery] string authorization_code, [FromQuery] string state)
        {
            return await _faireService.GetAccessToken(authorization_code, state);
        }
    }
}
