using System.ComponentModel.DataAnnotations;

namespace LexCore.API.Models
{
    public class RenewalAlert
    {
        [Key] public int AlertId { get; set; }
        public Guid ContractId { get; set; }
        public int DaysBeforeExpiry { get; set; }
        public bool EmailSent { get; set; } = false;
        public DateTime? SentAt { get; set; }
        public DateTime ScheduledAt { get; set; }
        public Contract Contract { get; set; } = null!;
    }
}
