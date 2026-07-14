using LexCore.API.Data;
using LexCore.API.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LexCore.API.Controllers;

public class AuditLogsController : BaseController
{
    private readonly AppDbContext _db;

    public AuditLogsController(ITenantContext tenant, AppDbContext db)
        : base(tenant)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        if (!IsAdmin) return ForbidRole("Admin");

        var logs = await _db.AuditLogs
            .Where(l => l.TenantId == Tenant.TenantId)
            .OrderByDescending(l => l.CreatedAt)
            .Select(l => new
            {
                l.LogId,
                l.Action,
                l.EntityType,
                l.EntityId,
                l.OldValue,
                l.NewValue,
                l.IpAddress,
                l.CreatedAt,
                UserId = l.UserId
            })
            .Take(500) // cap at 500 most recent
            .ToListAsync();

        return Ok(logs);
    }
}