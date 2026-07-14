namespace LexCore.API.Models;

public class ClientInquiry
{
    public Guid InquiryId { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid? ClientId { get; set; }
    public string ClientName { get; set; } = string.Empty;
    public string ClientEmail { get; set; } = string.Empty;
    public string? ClientPhone { get; set; }
    public string Subject { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string Status { get; set; } = "New";
    public Guid? AssignedLawyerId { get; set; }
    public DateTime? AssignedAt { get; set; }
    public string? AdminNotes { get; set; }
    public DateTime? RespondedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public Tenant Tenant { get; set; } = null!;
    public Client? Client { get; set; }
    public User? AssignedLawyer { get; set; }
}