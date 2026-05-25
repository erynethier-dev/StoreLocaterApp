using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Internal;
using Newtonsoft.Json;
using Serilog;
using StoreLocatorApp.Admin.Helper;
using StoreLocatorApp.Admin.Models;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Infrastructure.Data;
using System.Data;
using System.Text;
using System.Text.Json;
using JsonSerializer = System.Text.Json.JsonSerializer;

namespace StoreLocatorApp.Admin.Controllers
{
    [Authorize]
    public class HomeController : Controller
    {
        private readonly IConfiguration _configuration;
        private readonly UserManager<IdentityUser> _userManager;
        private readonly RoleManager<IdentityRole> _roleManager;
        private readonly SLContext _context;
        private string[] Days =
        {
            "Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"
        };
        public HomeController(
            UserManager<IdentityUser> userManager,
            RoleManager<IdentityRole> roleManager,
            IConfiguration iConfig,
        SLContext context)
        {
            _configuration = iConfig;
            _userManager = userManager;
            _roleManager = roleManager;
            _context = context;
        }

        #region GET METHODS
        public IActionResult Index()
        {
            return RedirectToAction("GetShopMasters");
        }
        public IActionResult GetShopMasters()
        {
            return View("Shopmasters");
        }

        public IActionResult GetRetailerLocations()
        {
            return View("RetailerLocations");
        }

        public async Task<IActionResult> AddEditLocation(int locationId)
        {
            vmRetailerLocation vmRLocation = new vmRetailerLocation();
            if (locationId > 0)
            {
                RetailerLocation? entity = await _context.RetailerLocations
                    .Include(x => x.Hrs)
                    .Include(x => x.RetailerMaster)
                    .AsNoTracking()
                    .FirstOrDefaultAsync(x => x.RetailerLocationId == locationId);
                if (entity != null)
                {
                    vmRLocation = new vmRetailerLocation
                    {
                        RetailerLocationId = entity.RetailerLocationId,
                        RetailerId = entity.RetailerMaster?.RetailerMasterId ?? 0,
                        RetailerName = entity.RetailerMaster?.Name ?? string.Empty,
                        Category = entity.RetailerMaster?.Category ?? string.Empty,
                        LocationName = entity.LocationName,
                        Address = entity.Address1,
                        City = entity.City,
                        State = entity.State,
                        Zipcode = entity.Zipcode,
                        GMapDirection = entity.GMapDirection ?? string.Empty,
                        StoreUrl = entity.StoreUrl ?? string.Empty,
                        PhoneNumber = entity.PhoneNumber ?? string.Empty,
                        Latitude = entity.Latitude ?? string.Empty,
                        Longitude = entity.Longitude ?? string.Empty,
                        LastUpdated = entity.LastUpdated,
                        Hrs = entity.Hrs?.Select(h => new vmOperationHour
                        {
                            HourId = h.HourId,
                            DayOfWeek = h.DayOfWeek,
                            From = h.From ?? string.Empty,
                            To = h.To ?? string.Empty,
                            Visible = h.Visible
                        }).ToList() ?? new List<vmOperationHour>()
                    };
                }
                else
                    return RedirectToAction("InternalServerError", "Error");
            }
            else
            {
                var retailers = await _context.RetailerMasters.AsNoTracking().ToListAsync();
                vmRLocation.Retailers = retailers.Select(x => new vmRetailerMaster { RetailerMasterId = x.RetailerMasterId, Name = x.Name }).ToList();
                vmRLocation.Hrs = MakeBlankHours();
            }
            return View("AddEditLocation", vmRLocation);
        }

        [Authorize(Roles = "Admin")]
        public IActionResult GetUsers()
        {
            List<vmUsers> vmUsers = new List<vmUsers>();
            var allUsers = _userManager.Users.Select(x => new vmUsers()
            {
                userID = x.Id,
                Email = x.Email ?? string.Empty,
                Username = x.UserName ?? string.Empty,
                IsActive = (x.LockoutEnd == null)
            }).OrderBy(x => x.Username).ToList();

            if (allUsers.Count > 0)
                vmUsers = allUsers;

            return View("UsersList", vmUsers);
        }

        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> AddEditUser(string userId)
        {
            vmAccount model = new vmAccount();

            if (!string.IsNullOrWhiteSpace(userId))
            {
                var user = await _userManager.FindByIdAsync(userId);

                if (user != null)
                {
                    var userRoles = await _userManager.GetRolesAsync(user);

                    model.Username = user.UserName ?? string.Empty;
                    model.Email = user.Email ?? string.Empty;

                    if (userRoles.Any())
                    {
                        model.Role = Enum.Parse<UserRole>(userRoles.First());
                    }
                    else
                    {
                        TempData["ErrorMessage"] = $"User '{user.UserName}' has no roles assigned.";
                    }
                }
                else
                {
                    TempData["ErrorMessage"] = $"User with ID '{userId}' was not found.";
                    return RedirectToAction("GetUsers");
                }
            }

            return View(model);
        }

        public async Task<IActionResult> ManageAccount()
        {
            vmAccount vmAccount = new vmAccount();
            IdentityUser? user = await _userManager.FindByNameAsync(User.Identity.Name);
            if (user != null)
            {
                vmAccount.Email = user.Email ?? string.Empty;
                vmAccount.Username = user.UserName ?? string.Empty;
                return View("ManageAccount", vmAccount);
            }
            else
                return new StatusCodeResult(401);
        }
        #endregion

        #region POST METHODS

        [HttpPost]
        public async Task<IActionResult> SaveRetailerLocation(vmRetailerLocation vmLocation)
        {
            try
            {
                if (ModelState.IsValid)
                {
                    if (vmLocation.RetailerLocationId > 0)
                    {
                        RetailerLocation? entity = await _context.RetailerLocations
                    .Include(x => x.Hrs)
                    .Include(x => x.RetailerMaster)
                    .FirstOrDefaultAsync(x => x.RetailerLocationId == vmLocation.RetailerLocationId);

                        if (entity != null)
                        {
                            entity.LocationName = vmLocation.LocationName;
                            entity.Address1 = vmLocation.Address;
                            entity.City = vmLocation.City;
                            entity.State = vmLocation.State;
                            entity.Zipcode = vmLocation.Zipcode;
                            entity.PhoneNumber = vmLocation.PhoneNumber;
                            entity.GMapDirection = vmLocation.GMapDirection;
                            entity.StoreUrl = vmLocation.StoreUrl;
                            entity.Latitude = vmLocation.Latitude;
                            entity.Longitude = vmLocation.Longitude;
                            entity.LastUpdated = DateTime.UtcNow;

                            var existingById = entity.Hrs.ToDictionary(h => h.HourId);

                            foreach (var vmHr in vmLocation.Hrs)
                            {
                                if (vmHr.HourId > 0 && existingById.TryGetValue(vmHr.HourId, out var existingHr))
                                {
                                    // Update existing row
                                    existingHr.DayOfWeek = vmHr.DayOfWeek;
                                    existingHr.From = string.IsNullOrWhiteSpace(vmHr.From) ? null : vmHr.From;
                                    existingHr.To = string.IsNullOrWhiteSpace(vmHr.To) ? null : vmHr.To;
                                    existingHr.Visible = vmHr.Visible;
                                }
                                else
                                {
                                    // Add new row
                                    entity.Hrs.Add(new OperationHour
                                    {
                                        DayOfWeek = vmHr.DayOfWeek,
                                        From = string.IsNullOrWhiteSpace(vmHr.From) ? null : vmHr.From,
                                        To = string.IsNullOrWhiteSpace(vmHr.To) ? null : vmHr.To,
                                        Visible = vmHr.Visible,
                                        RetailerLocationId = entity.RetailerLocationId
                                    });
                                }
                            }

                            await _context.SaveChangesAsync();
                            TempData["SuccessMessage"] = "Location updated successfully";
                        }
                        else
                        {
                            TempData["ErrorMessage"] = "Location Not found.";
                            return View("AddEditLocation", vmLocation);
                        }
                    }
                    else
                    {
                        var newEntity = new RetailerLocation
                        {
                            RetailerMasterId = vmLocation.RetailerId,
                            LocationName = vmLocation.LocationName,
                            Address1 = vmLocation.Address,
                            City = vmLocation.City,
                            State = vmLocation.State,
                            Zipcode = vmLocation.Zipcode,
                            PhoneNumber = vmLocation.PhoneNumber,
                            GMapDirection = vmLocation.GMapDirection,
                            StoreUrl = vmLocation.StoreUrl,
                            Latitude = vmLocation.Latitude,
                            Longitude = vmLocation.Longitude,
                            FirstUpdated = DateTime.UtcNow,
                            LastUpdated = DateTime.UtcNow,
                            Hrs = vmLocation.Hrs.Select(h => new OperationHour
                            {
                                DayOfWeek = h.DayOfWeek,
                                From = string.IsNullOrWhiteSpace(h.From) ? null : h.From,
                                To = string.IsNullOrWhiteSpace(h.To) ? null : h.To,
                                Visible = h.Visible
                            }).ToList()
                        };

                        _context.RetailerLocations.Add(newEntity);
                        await _context.SaveChangesAsync();

                        TempData["SuccessMessage"] = "Location created successfully";
                    }
                    return View("RetailerLocations");
                }
                else
                    return View("AddEditLocation", vmLocation);
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                TempData["ErrorMessage"] = "Unable to create location, Error Message : " + ex.Message;
                return View("AddEditLocation", vmLocation);
            }
        }
        [HttpPost]
        public async Task<IActionResult> ChangePassword(string userName, string oldPassword, string newPassword)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(userName) ||
                   string.IsNullOrWhiteSpace(oldPassword) ||
                   string.IsNullOrWhiteSpace(newPassword))
                {
                    return Json(new { success = false, message = "Username, old password, and new password are required." });
                }

                var user = await _userManager.FindByNameAsync(userName);
                if (user is null)
                {
                    return Json(new { success = false, message = $"User '{userName}' was not found." });
                }

                var result = await _userManager.ChangePasswordAsync(user, oldPassword, newPassword);

                if (result.Succeeded)
                {
                    return Json(new { success = true, message = "Password changed successfully." });
                }

                var errors = string.Join("; ", result.Errors.Select(e => e.Description));
                return Json(new { success = false, message = errors });
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                return Json(new { success = false, message = "Unable to change password, Error Message : " + ex.Message });
            }
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdatePassword(string userName, string newPassword)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(userName) || string.IsNullOrWhiteSpace(newPassword))
                {
                    return Json(new { success = false, message = "Username and new password are required." });
                }

                var user = await _userManager.FindByNameAsync(userName);
                if (user == null)
                {
                    return Json(new { success = false, message = $"User '{userName}' was not found." });
                }

                var token = await _userManager.GeneratePasswordResetTokenAsync(user);
                var result = await _userManager.ResetPasswordAsync(user, token, newPassword);

                if (result.Succeeded)
                {
                    return Json(new { success = true, message = "Password updated successfully." });
                }

                var errorMessage = string.Join("; ", result.Errors.Select(e => e.Description));
                return Json(new { success = false, message = errorMessage });
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                return Json(new { success = false, message = "Unable to change password, Error Message : " + ex.Message });
            }
        }

        [HttpPost]
        public async Task<IActionResult> ChangeEmail(string userName, string email)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(userName) || string.IsNullOrWhiteSpace(email))
                {
                    return Json(new { success = false, message = "Username and email are required." });
                }

                var user = await _userManager.FindByNameAsync(userName);
                if (user == null)
                {
                    return Json(new { success = false, message = $"User '{userName}' not found." });
                }

                if (string.Equals(user.Email, email, StringComparison.OrdinalIgnoreCase))
                {
                    return Json(new { success = false, message = "The new email address is the same as the current one." });
                }

                string token = await _userManager.GenerateChangeEmailTokenAsync(user, email);
                var result = await _userManager.ChangeEmailAsync(user, email, token);

                if (result.Succeeded)
                {
                    return Json(new { success = true, message = "Email updated successfully." });
                }

                var errorMessage = string.Join("; ", result.Errors.Select(e => e.Description));
                return Json(new { success = false, message = errorMessage });
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                return Json(new { success = false, message = "Unable to change email, Error Message : " + ex.Message });
            }
        }
        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> ChangeUserRole(string userName, int? role)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(userName) || role == null)
                {
                    return Json(new { success = false, message = "Username and role are required." });
                }

                var user = await _userManager.FindByNameAsync(userName);
                if (user == null)
                {
                    return Json(new { success = false, message = $"User '{userName}' was not found." });
                }

                string? enumRole = Enum.GetName(typeof(UserRole), role);
                if (string.IsNullOrEmpty(enumRole))
                {
                    return Json(new { success = false, message = "Invalid role selected." });
                }

                if (!await _roleManager.RoleExistsAsync(enumRole))
                {
                    return Json(new { success = false, message = $"Role '{enumRole}' does not exist in the system." });
                }

                var currentRoles = await _userManager.GetRolesAsync(user);
                if (currentRoles.Any())
                {
                    var removeResult = await _userManager.RemoveFromRolesAsync(user, currentRoles);
                    if (!removeResult.Succeeded)
                    {
                        var errors = string.Join("; ", removeResult.Errors.Select(e => e.Description));
                        return Json(new { success = false, message = $"Failed to remove existing roles: {errors}" });
                    }
                }

                var addResult = await _userManager.AddToRoleAsync(user, enumRole);
                if (addResult.Succeeded)
                {
                    return Json(new { success = true, message = $"User '{userName}' role updated to '{enumRole}' successfully." });
                }

                var errorMessage = string.Join("; ", addResult.Errors.Select(e => e.Description));
                return Json(new { success = false, message = $"Failed to assign role '{enumRole}': {errorMessage}" });
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                return Json(new { success = false, message = "Unable to change role, Error Message : " + ex.Message });
            }
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> SaveNewUser(vmAccount newUser)
        {
            try
            {
                ModelState.Remove("vmChangePassword.OldPassword");
                if (ModelState.IsValid)
                {
                    var user = new IdentityUser { UserName = newUser.Username, Email = newUser.Email };
                    var result = await _userManager.CreateAsync(user, newUser.vmChangePassword.NewPassword);

                    if (result.Succeeded)
                    {
                        if (await _roleManager.RoleExistsAsync(newUser.Role.ToString()))
                            await _userManager.AddToRoleAsync(user, newUser.Role.ToString());
                        return RedirectToAction("GetUsers");
                    }
                    else
                    {
                        foreach (var error in result.Errors)
                        {
                            ModelState.AddModelError(string.Empty, error.Description);
                        }
                        return View("AddEditUser", new vmAccount());
                    }
                }
                else
                {
                    return View("AddEditUser", new vmAccount());
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                TempData["ErrorMessage"] = "Unable to create user, Error Message : " + ex.Message;
                return View("AddEditUser", new vmAccount());
            }
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<JsonResult> DeleteRetailerLocations(List<int> locationIDs)
        {
            try
            {
                if (locationIDs == null || locationIDs.Count == 0)
                {
                    return Json(new { error = true, errorText = "No locations specified." });
                }

                int deleted = await _context.RetailerLocations
                       .Where(r => locationIDs.Contains(r.RetailerLocationId))
                       .ExecuteDeleteAsync();

                if (deleted > 0)
                {
                    return Json(new { success = true, message = $"Successfully deleted {deleted} location(s)." });
                }
                else
                {
                    return Json(new { error = true, errorText = "Couldn't find location(s)." });
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                return Json(new { error = true, errorText = ex.Message });
            }
        }

        #endregion

        #region EXPORT CSV FUNCTIONS

        [Authorize(Roles = "Admin")]
        public IActionResult ExportShopMastersDataToCSV([FromBody] ExportVM exportVM)
        {
            try
            {
                using var con = new SqlConnection(_configuration.GetConnectionString("DefaultConnection"));
                con.Open();

                string search = exportVM?.search ?? string.Empty;

                // same base SQL as GetShopMasterData but without paging
                string sql = @"
                    ;WITH LatestActive AS
                    (
                        SELECT
                            ss.ShopId,
                            ss.PlanId,
                            ss.ShopSubscriptionId,
                            ROW_NUMBER() OVER (PARTITION BY ss.ShopId ORDER BY ss.ShopSubscriptionId DESC) AS rn_active
                        FROM ShopSubscriptions ss
                        WHERE UPPER(ss.Status) = 'ACTIVE'
                    )
                    SELECT 
                        s.ShopId,
                        s.ShopName,
                        s.Email,
                        s.CreatedAt AS FirstInstalledAt,
                        p.PlanName,
                        g.ApiKey   AS GMapApiKey,
                        CAST(
                                  CASE WHEN EXISTS (SELECT 1 FROM Faires f WHERE f.ShopId = s.ShopId) 
                                       THEN 1 ELSE 0 END
                                  AS bit
                                ) AS FaireIntegration,
                                CAST(
                                  CASE WHEN EXISTS (SELECT 1 FROM ShopifyB2Bs sb WHERE sb.ShopId = s.ShopId) 
                                       THEN 1 ELSE 0 END
                                  AS bit
                                ) AS ShopifyB2BIntegration,
                        CAST(ISNULL(p.RetailerLocations, 0)      AS bit) AS RetailersIntegration
                    FROM Shops s
                    LEFT JOIN LatestActive la
                        ON la.ShopId = s.ShopId
                       AND la.rn_active = 1
                    LEFT JOIN PlanMasters p
                        ON p.PlanMasterId = la.PlanId
                    LEFT JOIN GMaps g
                        ON g.ShopId = s.ShopId
                    WHERE (@SearchText = N'' 
                           OR s.ShopName LIKE N'%' + @SearchText + N'%'
                           OR s.Email    LIKE N'%' + @SearchText + N'%')
                    ORDER BY s.ShopName;";

                using var cmd = new SqlCommand(sql, con);
                cmd.Parameters.Add("@SearchText", SqlDbType.NVarChar, 4000).Value = search;

                using var rdr = cmd.ExecuteReader();

                // CSV builder
                var sb = new StringBuilder();

                // header row
                sb.AppendLine(string.Join(",", new[]
                {
            "Shop Name","Email","First Installed At","Plan",
            "GMap API Key","Faire Integration","Shopify B2B Integration","Retailers Integration"
        }));

                // escape helper
                string Esc(object? v)
                {
                    var s = v?.ToString() ?? "";
                    return (s.Contains(',') || s.Contains('"') || s.Contains('\n'))
                        ? $"\"{s.Replace("\"", "\"\"")}\""
                        : s;
                }

                while (rdr.Read())
                {
                    var shopName = rdr["ShopName"]?.ToString();
                    var email = rdr["Email"]?.ToString();
                    var installed = rdr["FirstInstalledAt"] == DBNull.Value
                        ? ""
                        : ((DateTime)rdr["FirstInstalledAt"]).ToString("yyyy-MM-dd HH:mm:ss");
                    var plan = rdr["PlanName"]?.ToString();
                    var gmap = rdr["GMapApiKey"]?.ToString();

                    var faire = rdr["FaireIntegration"] != DBNull.Value && (bool)rdr["FaireIntegration"] ? "Yes" : "No";
                    var shopifyB2B = rdr["ShopifyB2BIntegration"] != DBNull.Value && (bool)rdr["ShopifyB2BIntegration"] ? "Yes" : "No";
                    var retailers = rdr["RetailersIntegration"] != DBNull.Value && (bool)rdr["RetailersIntegration"] ? "Yes" : "No";

                    sb.AppendLine(string.Join(",", new[]
                    {
                Esc(shopName),
                Esc(email),
                Esc(installed),
                Esc(plan),
                Esc(gmap),
                Esc(faire),
                Esc(shopifyB2B),
                Esc(retailers)
            }));
                }

                var csv = sb.ToString();
                var fileName = $"ShopMasters_Data-{DateTime.Now:MM-dd-yyyy-HH-mm-ss}.csv";

                return File(Encoding.UTF8.GetBytes(csv), "text/csv", fileName);
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                return BadRequest($"Export failed: {ex.Message}");
            }
        }
        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> ExportRLocationsDataToCSV([FromBody] ExportVM exportVM)
        {
            try
            {
                using var con = new SqlConnection(_configuration.GetConnectionString("DefaultConnection"));
                con.Open();

                string sql = @"
                    SELECT
                    rl.RetailerLocationId,
                    rm.Name         AS RetailerName,
                    rm.Category,
                    rl.LocationName,
                    rl.Address1     AS Address,
                    rl.City,
                    rl.State,
                    rl.Zipcode,
                    rl.PhoneNumber,
                    rl.GMapDirection,
                    rl.StoreUrl,
                    rl.Latitude,
                    rl.Longitude,
                    -- Hours per day (Visible=0 => 'Closed')
                    MAX(CASE WHEN oh.DayOfWeek='Sunday'
                         THEN CASE WHEN oh.Visible=1
                               THEN CONCAT(ISNULL(oh.[From],'--'),' - ',ISNULL(oh.[To],'--'))
                               ELSE 'Closed' END END) AS SundayHours,
                    MAX(CASE WHEN oh.DayOfWeek='Monday'
                         THEN CASE WHEN oh.Visible=1
                               THEN CONCAT(ISNULL(oh.[From],'--'),' - ',ISNULL(oh.[To],'--'))
                               ELSE 'Closed' END END) AS MondayHours,
                    MAX(CASE WHEN oh.DayOfWeek='Tuesday'
                         THEN CASE WHEN oh.Visible=1
                               THEN CONCAT(ISNULL(oh.[From],'--'),' - ',ISNULL(oh.[To],'--'))
                               ELSE 'Closed' END END) AS TuesdayHours,
                    MAX(CASE WHEN oh.DayOfWeek='Wednesday'
                         THEN CASE WHEN oh.Visible=1
                               THEN CONCAT(ISNULL(oh.[From],'--'),' - ',ISNULL(oh.[To],'--'))
                               ELSE 'Closed' END END) AS WednesdayHours,
                    MAX(CASE WHEN oh.DayOfWeek='Thursday'
                         THEN CASE WHEN oh.Visible=1
                               THEN CONCAT(ISNULL(oh.[From],'--'),' - ',ISNULL(oh.[To],'--'))
                               ELSE 'Closed' END END) AS ThursdayHours,
                    MAX(CASE WHEN oh.DayOfWeek='Friday'
                         THEN CASE WHEN oh.Visible=1
                               THEN CONCAT(ISNULL(oh.[From],'--'),' - ',ISNULL(oh.[To],'--'))
                               ELSE 'Closed' END END) AS FridayHours,
                    MAX(CASE WHEN oh.DayOfWeek='Saturday'
                         THEN CASE WHEN oh.Visible=1
                               THEN CONCAT(ISNULL(oh.[From],'--'),' - ',ISNULL(oh.[To],'--'))
                               ELSE 'Closed' END END) AS SaturdayHours
                FROM RetailerLocations rl WITH (NOLOCK)
                LEFT JOIN RetailerMasters rm WITH (NOLOCK)
                  ON rm.RetailerMasterId = rl.RetailerMasterId
                LEFT JOIN OperationHours oh WITH (NOLOCK)
                  ON oh.RetailerLocationId = rl.RetailerLocationId
                WHERE (
                    @SearchText IS NULL OR @SearchText = '' OR
                    rm.Name        LIKE '%' + @SearchText + '%' OR
                    rl.LocationName LIKE '%' + @SearchText + '%' OR
                    rl.Address1    LIKE '%' + @SearchText + '%' OR
                    rl.City        LIKE '%' + @SearchText + '%' OR
                    rl.State       LIKE '%' + @SearchText + '%' OR
                    rl.Zipcode     LIKE '%' + @SearchText + '%' OR
                    rl.PhoneNumber LIKE '%' + @SearchText + '%' OR
                    rm.Category    LIKE '%' + @SearchText + '%'
                )
                GROUP BY
                    rl.RetailerLocationId, rm.Name, rm.Category, rl.LocationName,
                    rl.Address1, rl.City, rl.State, rl.Zipcode, rl.PhoneNumber,
                    rl.GMapDirection, rl.StoreUrl, rl.Latitude, rl.Longitude
                ORDER BY rm.Name, rl.LocationName;";

                using var cmd = new SqlCommand(sql, con)
                {
                    CommandTimeout = 180 // seconds
                };
                cmd.Parameters.Add("@SearchText", SqlDbType.VarChar).Value = (object?)exportVM?.search ?? string.Empty;


                await using var rdr = await cmd.ExecuteReaderAsync();

                cmd.Parameters.Add("@SearchText", SqlDbType.VarChar).Value = (object?)exportVM?.search ?? "";

                string Esc(object? v)
                {
                    var s = v?.ToString() ?? "";
                    return (s.Contains(',') || s.Contains('"') || s.Contains('\n'))
                        ? $"\"{s.Replace("\"", "\"\"")}\"" : s;
                }

                var sb = new StringBuilder();
                sb.AppendLine(string.Join(",", new[]{
                    "Retailer Name","Category","Location Name","Google Maps Directions",
                    "Address","City","State","Zip Code",
                    "Sunday Hours","Monday Hours","Tuesday Hours","Wednesday Hours",
                    "Thursday Hours","Friday Hours","Saturday Hours",
                    "Store URL","Phone Number","Latitude","Longitude"
                }));

                while (await rdr.ReadAsync())
                {
                    sb.AppendLine(string.Join(",", new[]
                    {
                        Esc(rdr["RetailerName"]),
                        Esc(rdr["Category"]),
                        Esc(rdr["LocationName"]),
                        Esc(rdr["GMapDirection"]),
                        Esc(rdr["Address"]),
                        Esc(rdr["City"]),
                        Esc(rdr["State"]),
                        Esc(rdr["Zipcode"]),
                        Esc(rdr["SundayHours"]),
                        Esc(rdr["MondayHours"]),
                        Esc(rdr["TuesdayHours"]),
                        Esc(rdr["WednesdayHours"]),
                        Esc(rdr["ThursdayHours"]),
                        Esc(rdr["FridayHours"]),
                        Esc(rdr["SaturdayHours"]),
                        Esc(rdr["StoreUrl"]),
                        Esc(rdr["PhoneNumber"]),
                        Esc(rdr["Latitude"]),
                        Esc(rdr["Longitude"])
                    }));
                }

                var csv = sb.ToString();
                var fileName = $"Retailer_locations_Data-{DateTime.Now:MM-dd-yyyy-HH-mm-ss}.csv";
                return File(Encoding.UTF8.GetBytes(csv), "text/csv", fileName);
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                return BadRequest($"Export failed: {ex.Message}");
            }
        }

        #endregion

        #region LoadTable Methods
        [HttpPost]
        [Authorize(Roles = "Admin")]
        public IActionResult GetShopMasterData([FromBody] dataTableReqModel model)
        {
            int recordsTotal = 0;
            int recordsFiltered = 0;
            try
            {
                using (SqlConnection con = new SqlConnection(_configuration.GetConnectionString("DefaultConnection")))
                {
                    try
                    {
                        con.Open();
                        using (SqlCommand oCmd = new SqlCommand("SELECT COUNT(*) FROM Shops", con))
                        {
                            recordsTotal = Convert.ToInt32(oCmd.ExecuteScalar());
                            recordsFiltered = recordsTotal;
                        }

                        // Filtered count (by ShopName/Email)
                        string search = model?.search?.value ?? string.Empty;
                        if (!string.IsNullOrEmpty(search))
                        {
                            using (SqlCommand cmd = new SqlCommand(@"
                            SELECT COUNT(*) 
                            FROM Shops s
                            WHERE (@SearchText = N'' 
                                   OR s.ShopName LIKE N'%' + @SearchText + N'%'
                                   OR s.Email    LIKE N'%' + @SearchText + N'%')
                        ", con))
                            {
                                cmd.Parameters.Add("@SearchText", SqlDbType.NVarChar).Value = search;
                                recordsFiltered = Convert.ToInt32(cmd.ExecuteScalar());
                            }
                        }

                        int iSortCol = model?.order?.FirstOrDefault()?.column ?? 0;
                        string iSortDir = (model?.order?.FirstOrDefault()?.dir ?? "asc").ToLowerInvariant();
                        string sortCol = iSortCol switch
                        {
                            0 => "ShopName",
                            1 => "Email",
                            2 => "CreatedAt",
                            _ => "ShopName"
                        };
                        string sortDir = (iSortDir == "desc") ? "DESC" : "ASC";

                        //Page boundaries
                        int start = model?.start ?? 0;
                        int length = model?.length ?? 10;
                        int end = (length > 0) ? (start + length) : int.MaxValue;

                        string sql = $@"
                            ;WITH Base AS
                            (
                                SELECT 
                                    s.ShopId,
                                    s.ShopName,
                                    s.Email,
                                    s.CreatedAt,
                                    ROW_NUMBER() OVER (ORDER BY {sortCol} {sortDir}, s.ShopId ASC) AS rn
                                FROM Shops s
                                WHERE (@SearchText = N'' 
                                       OR s.ShopName LIKE N'%' + @SearchText + N'%'
                                       OR s.Email    LIKE N'%' + @SearchText + N'%')
                            ),
                            -- Latest ACTIVE subscription per shop (TOP 1 by ShopSubscriptionId DESC) via ROW_NUMBER
                            LatestActive AS
                            (
                                SELECT
                                    ss.ShopId,
                                    ss.PlanId,
                                    ss.ShopSubscriptionId,
                                    ROW_NUMBER() OVER (PARTITION BY ss.ShopId ORDER BY ss.ShopSubscriptionId DESC) AS rn_active
                                FROM ShopSubscriptions ss
                                WHERE UPPER(ss.Status) = 'ACTIVE'
                            )
                            SELECT 
                                b.ShopId,
                                b.ShopName,
                                b.Email,
                                b.CreatedAt AS FirstInstalledAt,
                                p.PlanName,
                                g.ApiKey   AS GMapApiKey,
                                CAST(
                                  CASE WHEN EXISTS (SELECT 1 FROM Faires f WHERE f.ShopId = b.ShopId) 
                                       THEN 1 ELSE 0 END
                                  AS bit
                                ) AS FaireIntegration,
                                CAST(
                                  CASE WHEN EXISTS (SELECT 1 FROM ShopifyB2Bs sb WHERE sb.ShopId = b.ShopId) 
                                       THEN 1 ELSE 0 END
                                  AS bit
                                ) AS ShopifyB2BIntegration,
                                CAST(ISNULL(p.RetailerLocations, 0)      AS bit) AS RetailersIntegration
                            FROM Base b
                            LEFT JOIN LatestActive la
                                ON la.ShopId = b.ShopId
                               AND la.rn_active = 1                  -- pick the latest ACTIVE subscription
                            LEFT JOIN PlanMasters p
                                ON p.PlanMasterId = la.PlanId
                            LEFT JOIN GMaps g
                                ON g.ShopId = b.ShopId
                            WHERE b.rn > @Start AND b.rn <= @End
                            ORDER BY b.rn;";

                        using SqlCommand oCmd3 = new SqlCommand(sql, con);
                        oCmd3.Parameters.Add("@SearchText", SqlDbType.NVarChar, 4000).Value = search;
                        oCmd3.Parameters.Add("@Start", SqlDbType.Int).Value = start;
                        oCmd3.Parameters.Add("@End", SqlDbType.Int).Value = end;

                        using var rdr = oCmd3.ExecuteReader();
                        var list = new List<vmShopMaster>();

                        while (rdr.Read())
                        {
                            list.Add(new vmShopMaster
                            {
                                ShopId = rdr.GetInt32(rdr.GetOrdinal("ShopId")),
                                Shop = rdr.GetString(rdr.GetOrdinal("ShopName")),
                                StoreEmail = rdr.IsDBNull(rdr.GetOrdinal("Email")) ? "-" : rdr.GetString(rdr.GetOrdinal("Email")),
                                FirstInstalledAt = rdr.IsDBNull(rdr.GetOrdinal("FirstInstalledAt"))
                                    ? (DateTime?)null
                                    : rdr.GetDateTime(rdr.GetOrdinal("FirstInstalledAt")),
                                Plan = rdr.IsDBNull(rdr.GetOrdinal("PlanName")) ? "-" : rdr.GetString(rdr.GetOrdinal("PlanName")),
                                GMapApiKey = rdr.IsDBNull(rdr.GetOrdinal("GMapApiKey")) ? "-" : rdr.GetString(rdr.GetOrdinal("GMapApiKey")),
                                FaireIntegration = !rdr.IsDBNull(rdr.GetOrdinal("FaireIntegration")) && rdr.GetBoolean(rdr.GetOrdinal("FaireIntegration")),
                                ShopifyB2BIntegration = !rdr.IsDBNull(rdr.GetOrdinal("ShopifyB2BIntegration")) && rdr.GetBoolean(rdr.GetOrdinal("ShopifyB2BIntegration")),
                                RetailersIntegration = !rdr.IsDBNull(rdr.GetOrdinal("RetailersIntegration")) && rdr.GetBoolean(rdr.GetOrdinal("RetailersIntegration")),
                            });
                        }

                        return Json(new { model?.draw, recordsTotal, recordsFiltered, data = list });
                    }
                    finally
                    {
                        con.Close();
                    }
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                throw;
            }
        }
        [HttpPost]
        public IActionResult GetRetailerLocationsData([FromBody] dataTableReqModel model)
        {
            int recordsTotal = 0;
            int recordsFiltered = 0;

            var sortMap = new Dictionary<int, string>
            {
                { 1, "rm.Name" },
                { 2, "rl.LocationName" },
                { 3, "rl.City" },
                { 4, "rl.GMapDirection" },
                { 5, "rl.LastUpdated" },
                { 6, "rl.StoreUrl" },
                { 7, "rl.PhoneNumber" },
                { 8, "rl.Latitude" },
                { 9, "rl.Longitude" },
                { 10, "rm.Category" },
                { 11, "rl.LastUpdated" }
            };

            try
            {
                int iSortCol = model?.order?.FirstOrDefault()?.column ?? 1;
                string iSortDir = (model?.order?.FirstOrDefault()?.dir ?? "asc").Equals("desc", StringComparison.OrdinalIgnoreCase) ? "DESC" : "ASC";
                string sortCol = sortMap.ContainsKey(iSortCol) ? sortMap[iSortCol] : "rm.Name";

                using (SqlConnection con = new SqlConnection(_configuration.GetConnectionString("DefaultConnection")))
                {
                    try
                    {
                        con.Open();
                        // total count (no filters)
                        using (var cmdTotal = new SqlCommand("SELECT COUNT(*) FROM RetailerLocations WITH (NOLOCK)", con))
                        {
                            recordsTotal = Convert.ToInt32(cmdTotal.ExecuteScalar());
                            recordsFiltered = recordsTotal;
                        }

                        string baseFrom = @"
                        FROM RetailerLocations rl WITH (NOLOCK)
                        LEFT JOIN RetailerMasters rm WITH (NOLOCK) ON rm.RetailerMasterId = rl.RetailerMasterId
                        ";

                        // count with filters
                        string countQuery = "SELECT COUNT(*) " + baseFrom + " WHERE 1=1 ";

                        string selectQuery = $@"
                            SELECT 
                                rl.RetailerLocationId,
                                rm.Name AS RetailerName,
                                rm.Category,
                                rl.LocationName,
                                rl.Address1,
                                rl.City,
                                rl.State,
                                rl.Zipcode,
                                rl.PhoneNumber,
                                rl.GMapDirection,
                                rl.StoreUrl,
                                rl.LastUpdated,
                                rl.Latitude,
                                rl.Longitude,
                                (
                                    SELECT 
                                        oh.DayOfWeek, 
                                        oh.[From], 
                                        oh.[To],
                                        oh.Visible
                                    FROM OperationHours oh WITH (NOLOCK)
                                    WHERE oh.RetailerLocationId = rl.RetailerLocationId
                                    FOR JSON PATH
                                ) AS HrsJson,
                                ROW_NUMBER() OVER (ORDER BY {sortCol} {iSortDir}, rl.RetailerLocationId ASC) AS row
                            {baseFrom}
                            WHERE 1=1
                        ";

                        // ----- filters -----
                        var conditions = new List<string>();
                        // global search
                        if (!string.IsNullOrWhiteSpace(model?.search?.value))
                        {
                            string search = @"(
                                rm.Name LIKE '%' + @SearchText + '%' OR
                                rl.LocationName LIKE '%' + @SearchText + '%' OR
                                rl.Address1 LIKE '%' + @SearchText + '%' OR
                                rl.City LIKE '%' + @SearchText + '%' OR
                                rl.State LIKE '%' + @SearchText + '%' OR
                                rm.Category LIKE '%' + @SearchText + '%'
                            )";
                            conditions.Add(search);
                        }

                        if (conditions.Count > 0)
                        {
                            string where = " AND " + string.Join(" AND ", conditions);
                            countQuery += where;
                            selectQuery += where;
                        }

                        // ----- page window via ROW_NUMBER -----
                        string pagedSql =
                            $"SELECT * FROM ({selectQuery}) A WHERE A.row > @RowStart" +
                            (model?.length > 0 ? " AND A.row <= @RowEnd" : "");

                        // run page query
                        var cmd = new SqlCommand(pagedSql, con);
                        cmd.Parameters.Add("@SearchText", SqlDbType.VarChar).Value =
                            string.IsNullOrWhiteSpace(model?.search?.value) ? "" : model.search.value;

                        int rowStart = model.start;
                        int rowEnd = model.start + (model.length > 0 ? model.length : recordsTotal);
                        cmd.Parameters.Add("@RowStart", SqlDbType.Int).Value = rowStart;
                        cmd.Parameters.Add("@RowEnd", SqlDbType.Int).Value = rowEnd;

                        using var rdr = cmd.ExecuteReader();
                        var dt = new DataTable();
                        dt.Load(rdr);

                        // compute filtered count
                        var cmdCount = new SqlCommand(countQuery, con);
                        cmdCount.Parameters.Add("@SearchText", SqlDbType.VarChar).Value =
                            string.IsNullOrWhiteSpace(model?.search?.value) ? "" : model.search.value;
                        recordsFiltered = Convert.ToInt32(cmdCount.ExecuteScalar());


                        // map to view model
                        var data = dt.AsEnumerable().Select(row =>
                        {
                            // hours from JSON -> list
                            var hrsJson = row.Field<string>("HrsJson");
                            List<vmOperationHour> hrs;
                            try
                            {
                                hrs = string.IsNullOrWhiteSpace(hrsJson)
                                    ? new List<vmOperationHour>()
                                    : JsonSerializer.Deserialize<List<vmOperationHour>>(hrsJson, new JsonSerializerOptions
                                    {
                                        PropertyNameCaseInsensitive = true
                                    }) ?? new List<vmOperationHour>();
                            }
                            catch
                            {
                                hrs = new List<vmOperationHour>();
                            }

                            return new vmRetailerLocation
                            {
                                RetailerLocationId = row.Field<int>("RetailerLocationId"),
                                RetailerName = S(row, "RetailerName"),
                                Category = S(row, "Category"),
                                LocationName = S(row, "LocationName") ?? string.Empty, // required -> fallback to empty
                                Address = S(row, "Address1"),
                                City = S(row, "City"),
                                State = S(row, "State"),
                                Zipcode = S(row, "Zipcode"),
                                PhoneNumber = S(row, "PhoneNumber"),
                                GMapDirection = S(row, "GMapDirection"),
                                StoreUrl = S(row, "StoreUrl"),
                                LastUpdated = row.Field<DateTime?>("LastUpdated") ?? DateTime.UtcNow,
                                Latitude = S(row, "Latitude"),
                                Longitude = S(row, "Longitude"),
                                Hrs = hrs
                            };
                        }).ToList();

                        return Json(new { model.draw, recordsTotal, recordsFiltered, data });
                    }
                    finally
                    {
                        con.Close();
                    }
                }
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                throw;
            }
        }
        #endregion

        public class ExportVM
        {
            public string? search { get; set; }
        }

        private string? S(DataRow row, string col) => row.IsNull(col) ? string.Empty : Convert.ToString(row[col])?.Trim();

        private List<vmOperationHour> MakeBlankHours()
        {
            return Days.Select(d => new vmOperationHour
            {
                DayOfWeek = d,
                From = string.Empty,
                To = string.Empty,
                Visible = false
            }).ToList();
        }
    }
}
