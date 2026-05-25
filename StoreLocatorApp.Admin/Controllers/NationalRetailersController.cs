using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Serilog;
using StoreLocatorApp.Admin.Models;
using StoreLocatorApp.Domain.Entities;
using StoreLocatorApp.Infrastructure.Data;
using System.Data;
using System.Linq.Expressions;
using System.Text.RegularExpressions;
using static StoreLocatorApp.Admin.Controllers.HomeController;

namespace StoreLocatorApp.Admin.Controllers
{
    [Authorize]
    public class NationalRetailersController : Controller
    {
        private readonly SLContext _context;
        private readonly IConfiguration _configuration;
        public NationalRetailersController(SLContext context, IConfiguration config)
        {
            _context = context;
            _configuration = config;
        }

        public IActionResult Index()
        {
            return RedirectToAction("GetNationalRetailers");
        }
        public IActionResult GetNationalRetailers()
        {
            return View("NationalRetailers");
        }

        [HttpGet]
        public async Task<IActionResult> AddEditRetailer(int? retailerId)
        {
            if (retailerId == null)
            {
                return View(new vmRetailer());
            }

            RetailerMaster? r = await _context.RetailerMasters.AsNoTracking()
                .FirstOrDefaultAsync(x => x.RetailerMasterId == retailerId.Value);

            if (r == null)
            {
                TempData["ErrorMessage"] = "Retailer not found";
                return RedirectToAction(nameof(GetNationalRetailers));
            }
            string domain = _configuration.GetValue<string>("APIDomain")!;
            return View(new vmRetailer
            {
                RetailerMasterId = r.RetailerMasterId,
                Name = r.Name,
                Category = r.Category,
                Logo = string.IsNullOrEmpty(r.Logo) ? string.Empty : $"{domain}{r.Logo}"
            });
        }

        [HttpPost]
        public async Task<IActionResult> GetNationalRetailersData([FromBody] dataTableReqModel model)
        {
            try
            {
                string domain = _configuration.GetValue<string>("APIDomain")!;

                IQueryable<RetailerMaster> q = _context.RetailerMasters.AsNoTracking();

                var searchText = model?.search?.value?.Trim();
                if (!string.IsNullOrWhiteSpace(searchText))
                {
                    var like = $"%{searchText}%";
                    q = q.Where(r =>
                        EF.Functions.Like(r.Name, like) ||
                        (r.Category != null && EF.Functions.Like(r.Category, like))
                    );
                }

                // Counts
                var recordsTotal = await _context.RetailerMasters.AsNoTracking().CountAsync();
                var recordsFiltered = await q.CountAsync();

                var sortIdx = model?.order?.FirstOrDefault()?.column ?? 1;
                var sortDir = (model?.order?.FirstOrDefault()?.dir ?? "asc").Equals("desc", StringComparison.OrdinalIgnoreCase) ? "desc" : "asc";

                // Map DataTables column index -> property selector
                Expression<Func<RetailerMaster, object>> sortExpr = sortIdx switch
                {
                    0 => r => r.Name,
                    1 => r => r.Category!,
                    _ => r => r.Name
                };

                q = (sortDir == "desc") ? q.OrderByDescending(sortExpr) : q.OrderBy(sortExpr);

                var start = model?.start ?? 0;
                var length = model?.length ?? 10;
                if (length == -1)
                    length = recordsFiltered;

                var page = await q
                    .Skip(start)
                    .Take(length)
                    .Select(r => new vmRetailer
                    {
                        RetailerMasterId = r.RetailerMasterId,
                        Name = r.Name,
                        Category = r.Category,
                        Logo = string.IsNullOrEmpty(r.Logo) ? string.Empty : $"{domain}{r.Logo}"
                    })
                    .ToListAsync();

                return Ok(new
                {
                    draw = model?.draw ?? 0,
                    recordsTotal,
                    recordsFiltered,
                    data = page
                });
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                throw;
            }
        }

        [HttpPost]
        [ValidateAntiForgeryToken]
        [RequestSizeLimit(20_000_000)] // 20 MB max
        public async Task<IActionResult> AddEditRetailer(vmRetailer vm, string? submitAction)
        {
            vm.Name = vm.Name?.Trim() ?? "";

            if (!vm.RetailerMasterId.HasValue)
            {
                bool exists = await _context.RetailerMasters
                    .AsNoTracking()
                    .AnyAsync(r => r.Name.ToLower() == vm.Name.ToLower());

                if (exists)
                {
                    ModelState.AddModelError(nameof(vm.Name), "Retailer already exists.");
                }
            }
            else
            {
                bool existsOther = await _context.RetailerMasters
                    .AsNoTracking()
                    .AnyAsync(r => r.Name.ToLower() == vm.Name.ToLower() && r.RetailerMasterId != vm.RetailerMasterId.Value);

                if (existsOther)
                {
                    ModelState.AddModelError(nameof(vm.Name), "Retailer already exists.");
                }
            }

            if (!IsValidImage(vm.LogoFile))
            {
                ModelState.AddModelError(nameof(vm.LogoFile),
                    "Invalid file type. Allowed: PNG, JPG, WEBP, SVG.");
            }

            if (!ModelState.IsValid)
                return View(vm);

            string? newLogoUrl = await UploadImage(vm.LogoFile);
            if (vm.RetailerMasterId.HasValue)
            {
                RetailerMaster? entity = await _context.RetailerMasters
                    .FirstOrDefaultAsync(x => x.RetailerMasterId == vm.RetailerMasterId.Value);

                if (entity is null)
                {
                    TempData["ErrorMessage"] = "Retailer not found";
                    return View(vm);
                }

                entity.Name = vm.Name;
                entity.Category = vm.Category;

                if (vm.RemoveLogo && string.IsNullOrEmpty(newLogoUrl))
                {
                    // User removed existing logo and did not upload a new one
                    entity.Logo = null;
                }
                else if (!string.IsNullOrEmpty(newLogoUrl))
                {
                    entity.Logo = newLogoUrl;
                }
            }
            else
            {
                RetailerMaster entity = new RetailerMaster
                {
                    Name = vm.Name,
                    Category = vm.Category,
                    Logo = newLogoUrl
                };
                _context.RetailerMasters.Add(entity);
            }
            await _context.SaveChangesAsync();

            TempData["SuccessMessage"] = "Retailer saved successfully.";
            return RedirectToAction(nameof(GetNationalRetailers));
        }

        [HttpPost]
        public async Task<IActionResult> ExportNationalRetailersDataToCSV([FromBody] ExportVM exportVM)
        {
            try
            {
                IQueryable<RetailerMaster> q = _context.RetailerMasters.AsNoTracking();

                // Apply the same global search as your grid
                var searchText = exportVM?.search?.Trim();
                if (!string.IsNullOrWhiteSpace(searchText))
                {
                    var like = $"%{searchText}%";
                    q = q.Where(r =>
                        EF.Functions.Like(r.Name, like) ||
                        (r.Category != null && EF.Functions.Like(r.Category, like))
                    );
                }

                var rows = await q
                    .OrderBy(r => r.Name)
                    .Select(r => new
                    {
                        Name = r.Name,
                        Category = r.Category
                    })
                    .ToListAsync();

                var sb = new System.Text.StringBuilder();
                sb.AppendLine("Retailer Name,Category");

                foreach (var r in rows)
                {
                    sb.Append(Csv(r.Name)).Append(',')
                      .AppendLine(Csv(r.Category));
                }

                // UTF-8 BOM for Excel compatibility
                var utf8 = System.Text.Encoding.UTF8;
                var preamble = utf8.GetPreamble();
                var body = utf8.GetBytes(sb.ToString());
                var bytes = new byte[preamble.Length + body.Length];
                Buffer.BlockCopy(preamble, 0, bytes, 0, preamble.Length);
                Buffer.BlockCopy(body, 0, bytes, preamble.Length, body.Length);

                var filename = $"national_retailers_{DateTime.UtcNow:yyyyMMdd_HHmmss}.csv";
                return File(bytes, "text/csv", filename);
            }
            catch (Exception ex)
            {
                Log.Error(ex, ex.Message);
                throw;
            }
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

        private async Task<string?> UploadImage(IFormFile? file)
        {
            string? savedLogoFileName = null;
            if (file != null && file.Length > 0)
            {
                var uploadsFolder = _configuration.GetValue<string>("RetailerLogoFolderPath")!;

                // Build a safe unique filename
                var originalFileName = Path.GetFileNameWithoutExtension(file.FileName);
                var safeName = Regex.Replace(originalFileName ?? "logo", @"[^a-zA-Z0-9_-]", "_").Trim('_');
                var extension = (Path.GetExtension(file.FileName) ?? "").ToLowerInvariant();
                var shortGuid = Guid.NewGuid().ToString("N")[..8];
                var safeFileName = $"{safeName}-{shortGuid}{extension}";

                var fullPath = Path.Combine(uploadsFolder, safeFileName);

                // Save the new file
                using (var stream = new FileStream(fullPath, FileMode.Create))
                {
                    await file.CopyToAsync(stream);
                }

                savedLogoFileName = $"/Images/Retailer/{safeFileName}";
            }
            return savedLogoFileName;
        }

        private string Csv(string? value)
        {
            if (string.IsNullOrEmpty(value)) return "";
            var needsQuote = value.Contains(',') || value.Contains('"') || value.Contains('\n') || value.Contains('\r');
            var escaped = value.Replace("\"", "\"\"");
            return needsQuote ? $"\"{escaped}\"" : escaped;
        }
    }
}
