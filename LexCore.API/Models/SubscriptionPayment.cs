namespace LexCore.API.Models;

public class SubscriptionPayment
{
    public Guid PaymentId { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public string SubscriptionPlan { get; set; } = string.Empty;
    public int Amount { get; set; }
    public string Status { get; set; } = "Pending";
    public string? PaymentLinkId { get; set; }
    public string? PaymentLinkUrl { get; set; }
    public DateTime? PaidAt { get; set; }
    public DateTime? ValidUntil { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public Tenant Tenant { get; set; } = null!;
}