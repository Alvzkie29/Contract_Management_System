using System.ComponentModel.DataAnnotations;

namespace LexCore.API.Models
{
    public class Contract
    {
        [Key] public Guid ContractId { get; set; } = Guid.NewGuid();
        public Guid TenantId { get; set; }
        public Guid CreatedByUserId { get; set; }
        public Guid? TemplateId { get; set; }
        [Required, MaxLength(300)] public string Title { get; set; } = string.Empty;
        [Required, MaxLength(100)] public string ContractType { get; set; } = string.Empty;
        [MaxLength(50)] public string Status { get; set; } = "Draft";
        [Required, MaxLength(200)] public string PartyOneName { get; set; } = string.Empty;
        [MaxLength(255)] public string? PartyOneEmail { get; set; }
        [Required, MaxLength(200)] public string PartyTwoName { get; set; } = string.Empty;
        [MaxLength(255)] public string? PartyTwoEmail { get; set; }
        public string? Content { get; set; }
        public DateOnly? StartDate { get; set; }
        public DateOnly? ExpiryDate { get; set; }
        public DateOnly? SignedDate { get; set; }
        public bool IsDeleted { get; set; } = false;
        public DateTime? DeletedAt { get; set; }
        public Guid? DeletedByUserId { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        // Navigation
        public Tenant Tenant { get; set; } = null!;
        public User CreatedByUser { get; set; } = null!;
        public ContractTemplate? Template { get; set; }
        public ICollection<ContractVersion> Versions { get; set; } = new List<ContractVersion>();
        public ICollection<Approval> Approvals { get; set; } = new List<Approval>();
        public ICollection<ComplianceFlag> ComplianceFlags { get; set; } = new List<ComplianceFlag>();
        public ICollection<RenewalAlert> RenewalAlerts { get; set; } = new List<RenewalAlert>();
    }
}
