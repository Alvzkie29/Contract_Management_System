using System.ComponentModel.DataAnnotations;

namespace LexCore.API.Models
{
    public class LawSpecialization
    {
        [Key] public int SpecializationId { get; set; }
        [Required, MaxLength(100)] public string Name { get; set; } = string.Empty;
        [MaxLength(500)] public string? Description { get; set; }
        public ICollection<TenantSpecialization> TenantSpecializations { get; set; } = new List<TenantSpecialization>();
    }
}
