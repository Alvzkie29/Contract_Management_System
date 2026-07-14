using LexCore.API.Data;
using LexCore.API.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LexCore.API.Controllers;

public class UsersController : BaseController
{
    private readonly AppDbContext _db;

    public UsersController(ITenantContext tenant, AppDbContext db)
        : base(tenant)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var users = await _db.Users
            .Where(u => u.TenantId == Tenant.TenantId && !u.IsDeleted)
            .OrderBy(u => u.FullName)
            .Select(u => new
            {
                u.UserId,
                u.FullName,
                u.Email,
                u.Role,
                u.IsActive,
                u.CreatedAt
            })
            .ToListAsync();

        return Ok(users);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var user = await _db.Users
            .Where(u => u.UserId == id
                     && u.TenantId == Tenant.TenantId
                     && !u.IsDeleted)
            .Select(u => new
            {
                u.UserId,
                u.FullName,
                u.Email,
                u.Role,
                u.IsActive,
                u.CreatedAt
            })
            .FirstOrDefaultAsync();

        if (user == null) return NotFound();
        return Ok(user);
    }

    [HttpPatch("{id:guid}/deactivate")]
    public async Task<IActionResult> Deactivate(Guid id)
    {
        if (!IsAdmin) return ForbidRole("Admin");

        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.UserId == id
                                   && u.TenantId == Tenant.TenantId
                                   && !u.IsDeleted);

        if (user == null) return NotFound();

        // Prevent deactivating yourself
        if (user.UserId == Tenant.UserId)
            return BadRequest(new { message = "You cannot deactivate your own account." });

        user.IsActive = false;
        user.UpdatedAt = DateTime.UtcNow;

        _db.AuditLogs.Add(new Models.AuditLog
        {
            TenantId = Tenant.TenantId,
            UserId = Tenant.UserId,
            Action = "Deactivated",
            EntityType = "User",
            EntityId = user.UserId.ToString(),
            OldValue = user.FullName
        });

        await _db.SaveChangesAsync();
        return Ok(new { message = "User deactivated." });
    }

    [HttpPatch("{id:guid}/activate")]
    public async Task<IActionResult> Activate(Guid id)
    {
        if (!IsAdmin) return ForbidRole("Admin");

        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.UserId == id
                                   && u.TenantId == Tenant.TenantId
                                   && !u.IsDeleted);

        if (user == null) return NotFound();

        user.IsActive = true;
        user.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(new { message = "User activated." });
    }
}