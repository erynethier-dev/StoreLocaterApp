using Microsoft.AspNetCore.Mvc;

namespace StoreLocatorApp.Admin.Controllers
{
    public class ErrorController : Controller
    {
        [Route("Error/400")]
        public IActionResult BadRequest400()
        {
            return View("BadRequest");
        }

        [Route("Error/401")]
        public IActionResult Unauthorized401()
        {
            return View("Unauthorized");
        }
        [Route("Error/404")]
        public IActionResult PageNotFound()
        {
            return View();
        }
        [Route("Error/500")]
        public IActionResult InternalServerError()
        {
            return View();
        }
    }
}
