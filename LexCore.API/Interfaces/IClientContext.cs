namespace LexCore.API.Interfaces;

public interface IClientContext
{
    Guid ClientId { get; set; }
    bool IsAuthenticated { get; set; }
}

public class ClientContext : IClientContext
{
    public Guid ClientId { get; set; }
    public bool IsAuthenticated { get; set; } = false;
}