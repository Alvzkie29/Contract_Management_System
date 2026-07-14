using System.Security.Claims;
using LexCore.API.Interfaces;

namespace LexCore.API.Middleware;

public class TenantMiddleware
{
    private readonly RequestDelegate _next;

    public TenantMiddleware(RequestDelegate next) => _next = next;

    public async Task InvokeAsync(HttpContext context, ITenantContext tenantContext)
    {
        if (context.User.Identity?.IsAuthenticated == true)
        {
            var tenantClaim = context.User.FindFirst("tenantId")?.Value;
            var userClaim = context.User.FindFirst("userId")?.Value;
            var roleClaim = context.User.FindFirst(ClaimTypes.Role)?.Value;

            if (tenantClaim != null && Guid.TryParse(tenantClaim, out var tenantId))
                tenantContext.TenantId = tenantId;

            if (userClaim != null && Guid.TryParse(userClaim, out var userId))
                tenantContext.UserId = userId;

            tenantContext.Role = roleClaim ?? string.Empty;
            tenantContext.IsAuthenticated = true;
        }

        await _next(context);
    }
}