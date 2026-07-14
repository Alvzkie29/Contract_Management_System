using LexCore.API.Interfaces;

namespace LexCore.API.Middleware;

public class ClientMiddleware
{
    private readonly RequestDelegate _next;

    public ClientMiddleware(RequestDelegate next) => _next = next;

    public async Task InvokeAsync(HttpContext context, IClientContext clientContext)
    {
        if (context.User.Identity?.IsAuthenticated == true)
        {
            var clientClaim = context.User.FindFirst("clientId")?.Value;
            if (clientClaim != null && Guid.TryParse(clientClaim, out var clientId))
            {
                clientContext.ClientId = clientId;
                clientContext.IsAuthenticated = true;
            }
        }
        await _next(context);
    }
}