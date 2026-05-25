using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using StoreLocatorApp.Common.Helper;
using StoreLocatorApp.Domain.Entities;
using System.Text.Json;

namespace StoreLocatorApp.Infrastructure.Data
{
    public class SLContext : DbContext
    {
        public SLContext(DbContextOptions<SLContext> options) : base(options) { }

        public DbSet<ShopMaster> Shops { get; set; }
        public DbSet<Location> Locations { get; set; }
        public DbSet<Address> Addresses { get; set; }
        public DbSet<SocialMedia> SocialMedias { get; set; }
        public DbSet<OperationHour> OperationHours { get; set; }
        public DbSet<Marker> Markers { get; set; }
        public DbSet<MapDesigner> MapDesigners { get; set; }
        public DbSet<Settings> Settings { get; set; }
        public DbSet<SearchFilter> SearchFilters { get; set; }
        public DbSet<Faire> Faires { get; set; }
        public DbSet<ShopifyB2B> ShopifyB2Bs { get; set; }
        public DbSet<GMap> GMaps { get; set; }
        public DbSet<Retailer> Retailers { get; set; }
        public DbSet<RetailerMaster> RetailerMasters { get; set; }
        public DbSet<RetailerLocation> RetailerLocations { get; set; }
        public DbSet<RetailerStateMapping> RetailerStateMappings { get; set; }
        public DbSet<ShopMetric> ShopMetrics { get; set; }
        public DbSet<PlanMaster> PlanMasters { get; set; }
        public DbSet<ShopSubscription> ShopSubscriptions { get; set; }
        public DbSet<SyncFrequencyMaster> SyncFrequencyMasters { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            //Define the Primary Key
            modelBuilder.Entity<Retailer>()
                .HasKey(r => new { r.ShopId, r.RetailerMasterId });

            // Location Table Mapping
            modelBuilder.Entity<Location>()
                .HasIndex(l => l.ShopId);

            modelBuilder.Entity<ShopMaster>()
                .HasMany(s => s.Locations)
                .WithOne(l => l.Shop)
                .HasForeignKey(l => l.ShopId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Location>()
                .HasOne(l => l.Address)
                .WithOne(a => a.Location)
                .HasForeignKey<Address>(a => a.LocationId)
                .OnDelete(DeleteBehavior.Cascade); // Deletes Address if Location is deleted

            modelBuilder.Entity<Location>()
                .HasMany(l => l.Socials)
                .WithOne(s => s.Location)
                .HasForeignKey(s => s.LocationId)
                .OnDelete(DeleteBehavior.Cascade); // Deletes Socials if Location is deleted

            modelBuilder.Entity<Location>()
                .HasMany(l => l.Hrs)
                .WithOne(h => h.Location)
                .HasForeignKey(h => h.LocationId)
                .OnDelete(DeleteBehavior.Cascade); // Deletes Hours if Location is deleted

            modelBuilder.Entity<Location>()
                .HasOne(l => l.Marker)
                .WithOne(m => m.Location)
                .HasForeignKey<Marker>(m => m.LocationId)
                .OnDelete(DeleteBehavior.Cascade); // Deletes Marker if Location is deleted

            modelBuilder.Entity<ShopMaster>()
                .HasOne(s => s.MapDesigner)
                .WithOne(m => m.Shop)
                .HasForeignKey<MapDesigner>(m => m.ShopId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<ShopMaster>()
                .HasOne(s => s.Settings)
                .WithOne(m => m.Shop)
                .HasForeignKey<Settings>(s => s.ShopId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<ShopMaster>()
                .HasMany(sf => sf.SearchFilters)
                .WithOne(s => s.Shop)
                .HasForeignKey(sf => sf.ShopId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Faire>(e =>
            {
                e.HasOne(f => f.Shop)
                .WithOne(s => s.Faire)
                .HasForeignKey<Faire>(f => f.ShopId)
                .OnDelete(DeleteBehavior.Cascade);

                e.HasOne(e => e.SyncFrequencyMaster)
               .WithMany(m => m.Faires)
               .HasForeignKey(e => e.SyncFrequencyMasterId)
               .OnDelete(DeleteBehavior.Restrict);

                e.Property(e => e.SyncType)
                .HasDefaultValue(Constants.SYNC_MANUALLY);
            });

            modelBuilder.Entity<ShopifyB2B>(e =>
            {
                e.HasOne(b => b.Shop)
               .WithOne(s => s.ShopifyB2B)
               .HasForeignKey<ShopifyB2B>(b => b.ShopId)
               .OnDelete(DeleteBehavior.Cascade);

                e.HasOne(e => e.SyncFrequencyMaster)
                .WithMany(m => m.ShopifyB2Bs)
                .HasForeignKey(e => e.SyncFrequencyMasterId)
                .OnDelete(DeleteBehavior.Restrict);

                e.Property(e => e.SyncType)
                .HasDefaultValue(Constants.SYNC_MANUALLY);
            });

            modelBuilder.Entity<ShopMetric>(e =>
            {
                e.HasKey(x => new { x.ShopId, x.Date });
                e.Property(x => x.Date)
                 .HasColumnType("date")
                 .HasDefaultValueSql("CAST(GETDATE() AS date)");
                e.HasOne(x => x.Shop)
                 .WithMany(s => s.ShopMetrics)
                 .HasForeignKey(x => x.ShopId)
                 .OnDelete(DeleteBehavior.Cascade);

                e.HasIndex(x => new { x.ShopId, x.Date }).IsUnique();
            });

            modelBuilder.Entity<GMap>()
                .HasOne(g => g.Shop)
                .WithOne(s => s.GMap)
                .HasForeignKey<GMap>(g => g.ShopId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<ShopMaster>()
                .HasMany(r => r.RetailerMasters)
                .WithMany(s => s.Shops)
                .UsingEntity<Retailer>();

            modelBuilder.Entity<RetailerMaster>()
              .HasMany(r => r.RetailerLocations)
              .WithOne(s => s.RetailerMaster)
              .HasForeignKey(rm => rm.RetailerMasterId)
              .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<RetailerLocation>()
              .HasMany(r => r.Hrs)
              .WithOne(s => s.RetailerLocation)
              .HasForeignKey(rm => rm.RetailerLocationId)
              .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<PlanMaster>()
              .HasMany(p => p.ShopSubscriptions)
              .WithOne(s => s.Plan)
              .HasForeignKey(s => s.PlanId)
              .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<ShopSubscription>()
                .HasOne(s => s.Shop)
                .WithMany(s => s.ShopSubscriptions)
                .HasForeignKey(s => s.ShopId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<MapDesigner>()
                .HasIndex(m => m.ShopId);

            // Address Table Mapping
            modelBuilder.Entity<Address>()
                .HasKey(a => a.AddressId);

            // Social Media Table Mapping
            modelBuilder.Entity<SocialMedia>()
                .HasKey(s => s.SocialId);

            // Operation Hour Table Mapping
            modelBuilder.Entity<OperationHour>()
                .HasKey(h => h.HourId);

            // Marker Table Mapping
            modelBuilder.Entity<Marker>()
                .HasKey(m => m.MarkerId);

            modelBuilder.Entity<ShopMaster>()
                .HasKey(s => s.ShopId);

            modelBuilder.Entity<RetailerMaster>()
                .HasIndex(m => m.Name)
                .IsUnique();

            modelBuilder.Entity<ShopMaster>()
                .HasIndex(m => m.ShopName)
                .IsUnique();

            modelBuilder.Entity<Faire>()
                .HasIndex(m => m.ShopId)
                .IsUnique();

            modelBuilder.Entity<ShopifyB2B>()
                .HasIndex(m => m.ShopId)
                .IsUnique();

            modelBuilder.Entity<Location>()
                .HasIndex(m => m.FaireRetailerId);

            modelBuilder.Entity<Location>()
                .HasIndex(m => m.ShopifyB2BOrderId);

            modelBuilder.Entity<Location>()
                .HasIndex(m => m.SerpApiQuery);

            modelBuilder.Entity<RetailerStateMapping>()
                 .HasIndex(x => new { x.ShopId, x.RetailerMasterId, x.State })
                 .IsUnique();

            modelBuilder.Entity<RetailerLocation>()
                .HasIndex(r => r.City)
                .HasDatabaseName("IX_RL_City");

            modelBuilder.Entity<RetailerLocation>()
                .HasIndex(r => r.State)
                .HasDatabaseName("IX_RL_State");

            modelBuilder.Entity<RetailerLocation>()
                .HasIndex(r => r.Zipcode)
                .HasDatabaseName("IX_RL_Zipcode");

            modelBuilder.Entity<RetailerLocation>()
                .HasIndex(r => r.LocationName)
                .HasDatabaseName("IX_RL_LocationName");

            modelBuilder.Entity<RetailerMaster>()
                .HasIndex(r => r.Category)
                .HasDatabaseName("IX_RM_Category");

            // JSON Serialization for Tags
            var stringListValueConverter = new ValueConverter<List<string>?, string>(
                v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null), // Convert List<string> to JSON string
                v => JsonSerializer.Deserialize<List<string>>(v, (JsonSerializerOptions?)null) ?? new List<string>() // Convert JSON string to List<string>
            );

            var stringListValueComparer = new ValueComparer<List<string>?>(
               (c1, c2) => (c1 == null && c2 == null) || (c1 != null && c2 != null && c1.SequenceEqual(c2)), // Handle null safely
               c => c == null ? 0 : c.Aggregate(0, (a, v) => HashCode.Combine(a, v.GetHashCode())), // Generate hash safely
               c => c == null ? new List<string>() : c.ToList() // Ensure cloning handles null correctly
            );

            modelBuilder.Entity<Location>()
                .Property(l => l.Tags)
                .HasConversion(stringListValueConverter)
                .Metadata.SetValueComparer(stringListValueComparer);

            modelBuilder.Entity<Retailer>()
               .Property(l => l.Tags)
               .HasConversion(stringListValueConverter)
               .Metadata.SetValueComparer(stringListValueComparer);
        }
    }
}
