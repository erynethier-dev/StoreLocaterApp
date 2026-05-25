using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Serilog;
using StoreLocatorApp.Admin.Helper;
using StoreLocatorApp.Admin.Models;

namespace StoreLocatorApp.Admin.Controllers
{
    public class AuthController : Controller
    {
        private readonly SignInManager<IdentityUser> _signInManager;
        private readonly UserManager<IdentityUser> _userManager;
        private readonly RoleManager<IdentityRole> _roleManager;

        public AuthController(SignInManager<IdentityUser> signInManager, UserManager<IdentityUser> userManager, RoleManager<IdentityRole> roleManager)
        {
            _userManager = userManager;
            _signInManager = signInManager;
            _roleManager = roleManager;
        }

        #region GET METHODS
        [HttpGet]
        public IActionResult Login()
        {
            return View();
        }
        [HttpGet]
        public IActionResult Register()
        {
            return View();
        }
        [HttpGet]
        public IActionResult ThankYouRegister()
        {
            return View();
        }
        #endregion

        #region POST METHODS
        [HttpPost]
        public async Task<IActionResult> Login(vmLogin vmLogin)
        {
            try
            {
                if (ModelState.IsValid)
                {
                    var result = await _signInManager.PasswordSignInAsync(vmLogin.Username, vmLogin.Password, false, lockoutOnFailure: false);
                    if (result.Succeeded)
                    {
                        //var userClaims = new List<System.Security.Claims.Claim>
                        //{
                        //    new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.Name, vmLogin.Username)
                        //};

                        //var identity = new System.Security.Claims.ClaimsIdentity(userClaims,
                        //    Microsoft.AspNetCore.Authentication.Cookies.CookieAuthenticationDefaults.AuthenticationScheme);
                        //await HttpContext.SignInAsync(
                        //  Microsoft.AspNetCore.Authentication.Cookies.CookieAuthenticationDefaults.AuthenticationScheme,
                        //  new System.Security.Claims.ClaimsPrincipal(identity));

                        return RedirectToAction("Index", "Home");
                    }
                    else
                    {
                        ModelState.AddModelError(string.Empty, "Invalid login attempt.");
                        return View();
                    }
                }
                else
                {
                    return View();
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                return Content("error");
            }
        }
        [HttpPost]
        public async Task<IActionResult> Register(vmRegister vmRegister)
        {
            try
            {
                if (ModelState.IsValid)
                {
                    var user = new IdentityUser { UserName = vmRegister.Username, Email = vmRegister.Email };
                    //Lockout new registered user
                    user.LockoutEnd = DateTimeOffset.UtcNow.AddDays(TimeSpan.FromDays(365 * 200).TotalDays);
                    var result = await _userManager.CreateAsync(user, vmRegister.Password);

                    if (result.Succeeded)
                    {
                        if (await _roleManager.RoleExistsAsync(UserRole.DataEntry.ToString()))
                            await _userManager.AddToRoleAsync(user, UserRole.DataEntry.ToString());
                        return RedirectToAction("ThankYouRegister", "Auth");
                    }
                    else
                    {
                        foreach (var error in result.Errors)
                        {
                            ModelState.AddModelError(string.Empty, error.Description);
                        }
                        return View();
                    }
                }
                else
                {
                    return View();
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                return Content("error");
            }
        }
        [HttpPost]
        public async Task<IActionResult> Logout()
        {
            try
            {
                await _signInManager.SignOutAsync();
                return Content("success");
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                return new StatusCodeResult(500);
            }
        }
        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<JsonResult> SaveUserData(Guid userID, bool isActive)
        {
            try
            {
                var selectedUser = await _userManager.FindByIdAsync(userID.ToString());

                if (selectedUser == null)
                    return Json(new { error = true, errorText = $"User with ID '{userID}' was not found." });

                if (isActive)
                {
                    selectedUser.LockoutEnd = null;
                    selectedUser.LockoutEnabled = false;
                }
                else
                {
                    selectedUser.LockoutEnabled = true;
                    selectedUser.LockoutEnd = DateTimeOffset.UtcNow.AddYears(200);
                }

                var result = await _userManager.UpdateAsync(selectedUser);

                if (result.Succeeded)
                {
                    return Json(new { success = true, message = isActive ? "User account activated successfully." : "User account locked successfully." });
                }

                var errorMessage = string.Join("; ", result.Errors.Select(e => e.Description));
                return Json(new { error = true, errorText = $"Failed to update user: {errorMessage}" });
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                return Json(new { error = true, errorText = ex.Message });
            }
        }
        #endregion
    }
}
