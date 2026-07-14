namespace LexCore.API.Interfaces;

public interface ITenantContext
{
    Guid TenantId { get; set; }
    Guid UserId { get; set; }
    string Role { get; set; }
    bool IsAuthenticated { get; set; }
}

public class TenantContext : ITenantContext
{
    public Guid TenantId { get; set; }
    public Guid UserId { get; set; }
    public string Role { get; set; } = string.Empty;
    public bool IsAuthenticated { get; set; } = false;
}