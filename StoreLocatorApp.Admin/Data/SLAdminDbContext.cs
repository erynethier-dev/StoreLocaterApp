using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace StoreLocatorApp.Admin.Data
{
    public class SLAdminDbContext : IdentityDbContext
    {
        public SLAdminDbContext(DbContextOptions<SLAdminDbContext> options)
            : base(options)
        {
        }
    }
}
