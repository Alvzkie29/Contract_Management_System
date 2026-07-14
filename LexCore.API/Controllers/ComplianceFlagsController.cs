using LexCore.API.Data;
using LexCore.API.DTOs;
using LexCore.API.Interfaces;
using LexCore.API.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LexCore.API.Controllers;

public class ComplianceFlagsController : BaseController
{
    private readonly AppDbContext _db;

    public ComplianceFlagsController(ITenantContext tenant, AppDbContext db)
        : base(tenant)
    {
        _db = db;
    }

    // GET all flags for tenant
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var flags = await _db.ComplianceFlags
            .Where(f => f.Contract.TenantId == Tenant.TenantId)
            .OrderByDescending(f => f.CreatedAt)
            .Select(f => new
            {
                f.FlagId,
                f.ContractId,
                ContractTitle = f.Contract.Title,
                f.FlagType,
                f.Description,
                f.IsResolved,
                f.ResolvedAt,
                f.CreatedAt,
                FlaggedByName = f.FlaggedByUser.FullName,
                ResolvedByName = f.ResolvedByUserId != null
                    ? _db.Users
                        .Where(u => u.UserId == f.ResolvedByUserId)
                        .Select(u => u.FullName)
                        .FirstOrDefault()
                    : null
            })
            .ToListAsync();

        return Ok(flags);
    }

    // GET flags for a specific contract
    [HttpGet("contract/{contractId:guid}")]
    public async Task<IActionResult> GetByContract(Guid contractId)
    {
        var contract = await _db.Contracts
            .FirstOrDefaultAsync(c => c.ContractId == contractId
                                   && c.TenantId == Tenant.TenantId);

        if (contract == null) return NotFound();

        var flags = await _db.ComplianceFlags
            .Where(f => f.ContractId == contractId)
            .OrderByDescending(f => f.CreatedAt)
            .Select(f => new
            {
                f.FlagId,
                f.FlagType,
                f.Description,
                f.IsResolved,
                f.ResolvedAt,
                f.CreatedAt,
                FlaggedByName = f.FlaggedByUser.FullName
            })
            .ToListAsync();

        return Ok(flags);
    }

    // POST raise a flag
    [HttpPost]
    public async Task<IActionResult> Create(CreateFlagRequest req)
    {
        var contract = await _db.Contracts
            .FirstOrDefaultAsync(c => c.ContractId == req.ContractId
                                   && c.TenantId == Tenant.TenantId
                                   && !c.IsDeleted);

        if (contract == null) return NotFound();

        var flag = new ComplianceFlag
        {
            ContractId = req.ContractId,
            FlaggedByUserId = Tenant.UserId,
            FlagType = req.FlagType,
            Description = req.Description,
            IsResolved = false
        };

        _db.ComplianceFlags.Add(flag);

        _db.AuditLogs.Add(new AuditLog
        {
            TenantId = Tenant.TenantId,
            UserId = Tenant.UserId,
            Action = "FlagRaised",
            EntityType = "ComplianceFlag",
            EntityId = contract.ContractId.ToString(),
            NewValue = $"{req.FlagType}: {req.Description}"
        });

        await _db.SaveChangesAsync();
        return Ok(new { flag.FlagId, flag.FlagType, flag.Description });
    }

    // PATCH resolve a flag
    [HttpPatch("{id:int}/resolve")]
    public async Task<IActionResult> Resolve(int id)
    {
        var flag = await _db.ComplianceFlags
            .Include(f => f.Contract)
            .FirstOrDefaultAsync(f => f.FlagId == id
                                   && f.Contract.TenantId == Tenant.TenantId);

        if (flag == null) return NotFound();
        if (flag.IsResolved)
            return BadRequest(new { message = "This flag is already resolved." });

        flag.IsResolved = true;
        flag.ResolvedAt = DateTime.UtcNow;
        flag.ResolvedByUserId = Tenant.UserId;

        _db.AuditLogs.Add(new AuditLog
        {
            TenantId = Tenant.TenantId,
            UserId = Tenant.UserId,
            Action = "FlagResolved",
            EntityType = "ComplianceFlag",
            EntityId = flag.ContractId.ToString(),
            OldValue = flag.Description
        });

        await _db.SaveChangesAsync();
        return Ok(new { flag.FlagId, flag.IsResolved, flag.ResolvedAt });
    }
}