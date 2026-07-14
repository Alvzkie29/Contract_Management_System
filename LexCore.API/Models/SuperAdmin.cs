using System.ComponentModel.DataAnnotations;

namespace LexCore.API.Models
{
    public class SuperAdmin
    {
        [Key] public Guid SuperAdminId { get; set; } = Guid.NewGuid();
        [Required, MaxLength(150)] public string FullName { get; set; } = string.Empty;
        [Required, MaxLength(255)] public string Email { get; set; } = string.Empty;
        [Required, MaxLength(512)] public string PasswordHash { get; set; } = string.Empty;
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }
}
