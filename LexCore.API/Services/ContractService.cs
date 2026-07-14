using LexCore.API.Data;
using LexCore.API.DTOs;
using LexCore.API.Interfaces;
using LexCore.API.Models;
using Microsoft.EntityFrameworkCore;

namespace LexCore.API.Services;

public class ContractService
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenant;

    public ContractService(AppDbContext db, ITenantContext tenant)
    {
        _db = db;
        _tenant = tenant;
    }

    // ── GET ALL ──────────────────────────────────────────────
    public async Task<List<ContractSummaryResponse>> GetAllAsync()
    {
        return await _db.Contracts
            .Where(c => c.TenantId == _tenant.TenantId && !c.IsDeleted)
            .OrderByDescending(c => c.CreatedAt)
            .Select(c => new ContractSummaryResponse(
                c.ContractId,
                c.Title,
                c.ContractType,
                c.Status,
                c.PartyOneName,
                c.PartyTwoName,
                c.ExpiryDate,
                c.Versions.Count,
                c.CreatedAt
            ))
            .ToListAsync();
    }

    // ── GET BY ID ────────────────────────────────────────────
    public async Task<ContractResponse?> GetByIdAsync(Guid id)
    {
        return await _db.Contracts
            .Where(c => c.ContractId == id
                     && c.TenantId == _tenant.TenantId
                     && !c.IsDeleted)
            .Select(c => new ContractResponse(
                c.ContractId,
                c.TenantId,
                c.Title,
                c.ContractType,
                c.Status,
                c.PartyOneName,
                c.PartyOneEmail,
                c.PartyTwoName,
                c.PartyTwoEmail,
                c.Content,
                c.StartDate,
                c.ExpiryDate,
                c.SignedDate,
                c.Versions.Count,
                c.CreatedByUser.FullName,
                c.CreatedAt,
                c.UpdatedAt
            ))
            .FirstOrDefaultAsync();
    }

    // ── CREATE ───────────────────────────────────────────────
    public async Task<ContractResponse> CreateAsync(CreateContractRequest req)
    {
        var contract = new Contract
        {
            TenantId = _tenant.TenantId,
            CreatedByUserId = _tenant.UserId,
            TemplateId = req.TemplateId,
            Title = req.Title,
            ContractType = req.ContractType,
            Status = "Draft",
            PartyOneName = req.PartyOneName,
            PartyOneEmail = req.PartyOneEmail,
            PartyTwoName = req.PartyTwoName,
            PartyTwoEmail = req.PartyTwoEmail,
            Content = req.Content,
            StartDate = req.StartDate,
            ExpiryDate = req.ExpiryDate
        };

        _db.Contracts.Add(contract);

        // Save first version snapshot immediately
        var version = new ContractVersion
        {
            ContractId = contract.ContractId,
            EditedByUserId = _tenant.UserId,
            VersionNumber = 1,
            ContentSnapshot = req.Content ?? string.Empty,
            ChangeNote = req.ChangeNote ?? "Initial draft"
        };

        _db.ContractVersions.Add(version);

        // Write to audit log
        _db.AuditLogs.Add(new AuditLog
        {
            TenantId = _tenant.TenantId,
            UserId = _tenant.UserId,
            Action = "Created",
            EntityType = "Contract",
            EntityId = contract.ContractId.ToString(),
            NewValue = contract.Title
        });

        await _db.SaveChangesAsync();
        return (await GetByIdAsync(contract.ContractId))!;
    }

    // ── UPDATE ───────────────────────────────────────────────
    public async Task<ContractResponse?> UpdateAsync(Guid id, UpdateContractRequest req)
    {
        var contract = await _db.Contracts
            .Include(c => c.Versions)
            .FirstOrDefaultAsync(c => c.ContractId == id
                                   && c.TenantId == _tenant.TenantId
                                   && !c.IsDeleted);

        if (contract == null) return null;

        // Only Draft or Rejected contracts can be edited
        if (contract.Status != "Draft" && contract.Status != "Rejected")
            throw new InvalidOperationException(
                $"Contract in '{contract.Status}' status cannot be edited.");

        var oldContent = contract.Content;

        contract.Title = req.Title;
        contract.ContractType = req.ContractType;
        contract.PartyOneName = req.PartyOneName;
        contract.PartyOneEmail = req.PartyOneEmail;
        contract.PartyTwoName = req.PartyTwoName;
        contract.PartyTwoEmail = req.PartyTwoEmail;
        contract.Content = req.Content;
        contract.StartDate = req.StartDate;
        contract.ExpiryDate = req.ExpiryDate;
        contract.UpdatedAt = DateTime.UtcNow;

        // Save new version snapshot
        var nextVersion = contract.Versions.Count + 1;
        _db.ContractVersions.Add(new ContractVersion
        {
            ContractId = contract.ContractId,
            EditedByUserId = _tenant.UserId,
            VersionNumber = nextVersion,
            ContentSnapshot = req.Content ?? string.Empty,
            ChangeNote = req.ChangeNote ?? $"Version {nextVersion}"
        });

        _db.AuditLogs.Add(new AuditLog
        {
            TenantId = _tenant.TenantId,
            UserId = _tenant.UserId,
            Action = "Updated",
            EntityType = "Contract",
            EntityId = contract.ContractId.ToString(),
            OldValue = oldContent,
            NewValue = req.Content
        });

        await _db.SaveChangesAsync();
        return await GetByIdAsync(id);
    }

    // ── SOFT DELETE ──────────────────────────────────────────
    public async Task<bool> DeleteAsync(Guid id)
    {
        var contract = await _db.Contracts
            .FirstOrDefaultAsync(c => c.ContractId == id
                                   && c.TenantId == _tenant.TenantId
                                   && !c.IsDeleted);

        if (contract == null) return false;

        contract.IsDeleted = true;
        contract.DeletedAt = DateTime.UtcNow;
        contract.DeletedByUserId = _tenant.UserId;
        contract.UpdatedAt = DateTime.UtcNow;

        _db.AuditLogs.Add(new AuditLog
        {
            TenantId = _tenant.TenantId,
            UserId = _tenant.UserId,
            Action = "Deleted",
            EntityType = "Contract",
            EntityId = contract.ContractId.ToString(),
            OldValue = contract.Title
        });

        await _db.SaveChangesAsync();
        return true;
    }

    // ── GET VERSIONS ─────────────────────────────────────────
    public async Task<List<ContractVersionResponse>> GetVersionsAsync(Guid contractId)
    {
        // First verify the contract belongs to this tenant
        var exists = await _db.Contracts.AnyAsync(c =>
            c.ContractId == contractId &&
            c.TenantId == _tenant.TenantId &&
            !c.IsDeleted);

        if (!exists) return [];

        return await _db.ContractVersions
            .Where(v => v.ContractId == contractId)
            .OrderBy(v => v.VersionNumber)
            .Select(v => new ContractVersionResponse(
                v.VersionId,
                v.VersionNumber,
                v.ContentSnapshot,
                v.ChangeNote,
                v.EditedByUser.FullName,
                v.CreatedAt
            ))
            .ToListAsync();
    }

    // ── CHANGE STATUS ────────────────────────────────────────
    public async Task<ContractResponse?> ChangeStatusAsync(Guid id, string newStatus)
    {
        var contract = await _db.Contracts
            .FirstOrDefaultAsync(c => c.ContractId == id
                                   && c.TenantId == _tenant.TenantId
                                   && !c.IsDeleted);

        if (contract == null) return null;

        var oldStatus = contract.Status;
        contract.Status = newStatus;
        contract.UpdatedAt = DateTime.UtcNow;

        _db.AuditLogs.Add(new AuditLog
        {
            TenantId = _tenant.TenantId,
            UserId = _tenant.UserId,
            Action = "StatusChanged",
            EntityType = "Contract",
            EntityId = contract.ContractId.ToString(),
            OldValue = oldStatus,
            NewValue = newStatus
        });

        await _db.SaveChangesAsync();
        return await GetByIdAsync(id);
    }
}