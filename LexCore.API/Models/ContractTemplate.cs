using System.ComponentModel.DataAnnotations;

namespace LexCore.API.Models
{
    public class ContractTemplate
    {
        [Key] public Guid TemplateId { get; set; } = Guid.NewGuid();
        public Guid TenantId { get; set; }
        public Guid CreatedByUserId { get; set; }
        [Required, MaxLength(200)] public string Title { get; set; } = string.Empty;
        [Required, MaxLength(100)] public string ContractType { get; set; } = string.Empty;
        public string? DefaultContent { get; set; }
        public bool IsActive { get; set; } = true;
        public bool IsDeleted { get; set; } = false;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        public Tenant Tenant { get; set; } = null!;
        public User CreatedByUser { get; set; } = null!;
        public ICollection<ContractClause> Clauses { get; set; } = new List<ContractClause>();
        public ICollection<Contract> Contracts { get; set; } = new List<Contract>();
    }
}
