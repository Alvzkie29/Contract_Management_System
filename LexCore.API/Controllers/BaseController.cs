using LexCore.API.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LexCore.API.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class BaseController : ControllerBase
{
    protected readonly ITenantContext Tenant;

    public BaseController(ITenantContext tenant)
    {
        Tenant = tenant;
    }
    protected bool IsAdmin => Tenant.Role == "Admin";
    protected bool IsLawyer => Tenant.Role == "Lawyer";
    protected bool IsStaff => Tenant.Role == "Staff";

    protected IActionResult ForbidRole(string requiredRole)
        => StatusCode(403, new { message = $"Only {requiredRole}s can perform this action." });
}