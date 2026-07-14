using System.ComponentModel.DataAnnotations;

namespace LexCore.API.Models
{
    public class AuditLog
    {
        [Key] public Guid LogId { get; set; } = Guid.NewGuid();
        public Guid? TenantId { get; set; }
        public Guid? UserId { get; set; }
        [Required, MaxLength(100)] public string Action { get; set; } = string.Empty;
        [Required, MaxLength(100)] public string EntityType { get; set; } = string.Empty;
        [MaxLength(100)] public string? EntityId { get; set; }
        public string? OldValue { get; set; }
        public string? NewValue { get; set; }
        [MaxLength(50)] public string? IpAddress { get; set; }
        [MaxLength(500)] public string? UserAgent { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
