namespace LexCore.API.Models;

public class CasePayment
{
    public Guid PaymentId { get; set; } = Guid.NewGuid();
    public Guid InquiryId { get; set; }
    public Guid ClientId { get; set; }
    public Guid TenantId { get; set; }
    public int Amount { get; set; }
    public string Status { get; set; } = "Pending";
    public string? PaymentLinkId { get; set; }
    public string? PaymentLinkUrl { get; set; }
    public DateTime? PaidAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ClientInquiry Inquiry { get; set; } = null!;
    public Client Client { get; set; } = null!;
    public Tenant Tenant { get; set; } = null!;
}