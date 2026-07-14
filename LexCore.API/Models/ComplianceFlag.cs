using System.ComponentModel.DataAnnotations;

namespace LexCore.API.Models
{
    public class ComplianceFlag
    {
        [Key] public int FlagId { get; set; }
        public Guid ContractId { get; set; }
        public Guid FlaggedByUserId { get; set; }
        [Required, MaxLength(100)] public string FlagType { get; set; } = string.Empty;
        [Required, MaxLength(1000)] public string Description { get; set; } = string.Empty;
        public bool IsResolved { get; set; } = false;
        public DateTime? ResolvedAt { get; set; }
        public Guid? ResolvedByUserId { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public Contract Contract { get; set; } = null!;
        public User FlaggedByUser { get; set; } = null!;
    }
}
