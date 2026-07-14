using System.ComponentModel.DataAnnotations;

namespace LexCore.API.Models
{
    public class ContractVersion
    {
        [Key] public Guid VersionId { get; set; } = Guid.NewGuid();
        public Guid ContractId { get; set; }
        public Guid EditedByUserId { get; set; }
        public int VersionNumber { get; set; }
        [Required] public string ContentSnapshot { get; set; } = string.Empty;
        [MaxLength(500)] public string? ChangeNote { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public Contract Contract { get; set; } = null!;
        public User EditedByUser { get; set; } = null!;
    }
}
