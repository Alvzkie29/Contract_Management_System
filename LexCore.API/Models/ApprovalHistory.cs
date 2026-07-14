using System.ComponentModel.DataAnnotations;

namespace LexCore.API.Models
{
    public class ApprovalHistory
    {
        [Key] public int HistoryId { get; set; }
        public Guid ApprovalId { get; set; }
        public Guid ActedByUserId { get; set; }
        [MaxLength(50)] public string FromStatus { get; set; } = string.Empty;
        [MaxLength(50)] public string ToStatus { get; set; } = string.Empty;
        [MaxLength(1000)] public string? Remarks { get; set; }
        public DateTime ChangedAt { get; set; } = DateTime.UtcNow;
        public Approval Approval { get; set; } = null!;
        public User ActedByUser { get; set; } = null!;
    }
}
