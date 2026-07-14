using System.ComponentModel.DataAnnotations;

namespace LexCore.API.Models
{
    public class Approval
    {
        [Key] public Guid ApprovalId { get; set; } = Guid.NewGuid();
        public Guid ContractId { get; set; }
        public Guid AssignedToUserId { get; set; }
        public Guid RequestedByUserId { get; set; }
        [MaxLength(50)] public string Status { get; set; } = "Pending";
        [MaxLength(1000)] public string? Comments { get; set; }
        public DateTime? DecidedAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public Contract Contract { get; set; } = null!;
        public User AssignedToUser { get; set; } = null!;
        public User RequestedByUser { get; set; } = null!;
        public ICollection<ApprovalHistory> History { get; set; } = new List<ApprovalHistory>();
    }
}
