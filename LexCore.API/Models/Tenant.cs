using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LexCore.API.Models
{
    public class Tenant
    {
        [Key] public Guid TenantId { get; set; } = Guid.NewGuid();
        [Required, MaxLength(200)] public string Name { get; set; } = string.Empty;
        [Required, MaxLength(100)] public string Slug { get; set; } = string.Empty;
        [Required, MaxLength(255)] public string ContactEmail { get; set; } = string.Empty;
        [MaxLength(50)] public string? ContactPhone { get; set; }
        [MaxLength(500)] public string? Address { get; set; }
        [MaxLength(50)] public string SubscriptionPlan { get; set; } = "Basic";
        [MaxLength(500)] public string? LogoUrl { get; set; }
        public bool IsActive { get; set; } = true;
        public string? CoverPhotoUrl { get; set; }
        public string? LogoPublicId { get; set; }
        public string? CoverPublicId { get; set; }
        public string? SubscriptionStatus { get; set; } = "Trial";
        public DateTime? SubscriptionValidUntil { get; set; }
        public ICollection<SubscriptionPayment> SubscriptionPayments { get; set; } = new List<SubscriptionPayment>();
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
        public string FirmCode { get; set; } = string.Empty;

        // Navigation
        public ICollection<User> Users { get; set; } = new List<User>();
        public ICollection<Contract> Contracts { get; set; } = new List<Contract>();
        public ICollection<TenantSpecialization> TenantSpecializations { get; set; } = new List<TenantSpecialization>();
    }
}
