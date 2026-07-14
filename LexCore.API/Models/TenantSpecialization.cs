using System.ComponentModel.DataAnnotations;

namespace LexCore.API.Models
{
    public class TenantSpecialization
    {
        [Key] public int Id { get; set; }
        public Guid TenantId { get; set; }
        public int SpecializationId { get; set; }
        public Tenant Tenant { get; set; } = null!;
        public LawSpecialization LawSpecialization { get; set; } = null!;
    }
}
