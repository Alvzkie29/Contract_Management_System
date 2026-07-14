using System.ComponentModel.DataAnnotations;

namespace LexCore.API.Models
{
    public class TwoFactorAuth
    {
        [Key] public int TwoFAId { get; set; }
        public Guid UserId { get; set; }
        [Required, MaxLength(256)] public string SecretKey { get; set; } = string.Empty;
        public bool IsEnabled { get; set; } = false;
        public DateTime? LastUsedAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public User User { get; set; } = null!;
    }
}
