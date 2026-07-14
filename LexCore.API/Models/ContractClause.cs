using System.ComponentModel.DataAnnotations;

namespace LexCore.API.Models
{
    public class ContractClause
    {
        [Key] public int ClauseId { get; set; }
        public Guid TemplateId { get; set; }
        [Required, MaxLength(200)] public string ClauseTitle { get; set; } = string.Empty;
        [Required] public string ClauseBody { get; set; } = string.Empty;
        public int SortOrder { get; set; } = 0;
        public bool IsOptional { get; set; } = false;
        public ContractTemplate Template { get; set; } = null!;
    }
}
