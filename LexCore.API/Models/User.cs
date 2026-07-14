using System.ComponentModel.DataAnnotations;

namespace LexCore.API.Models
{
    public class User
    {
        [Key] public Guid UserId { get; set; } = Guid.NewGuid();
        public Guid TenantId { get; set; }
        [Required, MaxLength(150)] public string FullName { get; set; } = string.Empty;
        [Required, MaxLength(255)] public string Email { get; set; } = string.Empty;
        [Required, MaxLength(512)] public string PasswordHash { get; set; } = string.Empty;
        [MaxLength(50)] public string Role { get; set; } = "Staff"; // Admin | Lawyer | Staff
        public bool IsActive { get; set; } = true;
        public bool IsDeleted { get; set; } = false;
        public DateTime? DeletedAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
        public string? PasswordResetToken { get; set; }
        public DateTime? PasswordResetTokenExpiresAt { get; set; }

        // Navigation
        public Tenant Tenant { get; set; } = null!;
        public TwoFactorAuth? TwoFactorAuth { get; set; }
    }

}
