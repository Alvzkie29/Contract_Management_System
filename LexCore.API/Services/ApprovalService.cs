using LexCore.API.Data;
using LexCore.API.DTOs;
using LexCore.API.Interfaces;
using LexCore.API.Models;
using Microsoft.EntityFrameworkCore;

namespace LexCore.API.Services;

public class ApprovalService
{
    private readonly AppDbContext _db;
    private readonly ITenantContext _tenant;
    private readonly EmailService _email;

    public ApprovalService(AppDbContext db, ITenantContext tenant, EmailService email)
    {
        _db = db;
        _tenant = tenant;
        _email = email;
    }

    // ── STEP 1: Staff submits to specific Lawyer ─────────────
    public async Task<ContractResponse?> SubmitContractAsync(
        Guid contractId, Guid assignedLawyerId)
    {
        var contract = await _db.Contracts
            .FirstOrDefaultAsync(c => c.ContractId == contractId
                                   && c.TenantId == _tenant.TenantId
                                   && !c.IsDeleted);

        if (contract == null) return null;

        if (contract.Status != "Draft" && contract.Status != "Rejected")
            throw new InvalidOperationException(
                $"Only Draft or Rejected contracts can be submitted. Current: {contract.Status}");

        // Verify the assigned user is a Lawyer in this tenant
        var lawyer = await _db.Users.FirstOrDefaultAsync(u =>
            u.UserId == assignedLawyerId &&
            u.TenantId == _tenant.TenantId &&
            u.Role == "Lawyer" &&
            u.IsActive &&
            !u.IsDeleted);

        if (lawyer == null)
            throw new InvalidOperationException(
                "Selected user is not a Lawyer in this firm.");

        var oldStatus = contract.Status;
        contract.Status = "Submitted";
        contract.UpdatedAt = DateTime.UtcNow;

        // Create approval record for the Lawyer
        var approval = new Approval
        {
            ContractId = contractId,
            AssignedToUserId = assignedLawyerId,
            RequestedByUserId = _tenant.UserId,
            Status = "Pending",
            Comments = "Submitted for lawyer review"
        };

        _db.Approvals.Add(approval);

        _db.ApprovalHistory.Add(new ApprovalHistory
        {
            ApprovalId = approval.ApprovalId,
            ActedByUserId = _tenant.UserId,
            FromStatus = oldStatus,
            ToStatus = "Submitted",
            Remarks = $"Submitted to {lawyer.FullName} for review"
        });

        _db.AuditLogs.Add(new AuditLog
        {
            TenantId = _tenant.TenantId,
            UserId = _tenant.UserId,
            Action = "Submitted",
            EntityType = "Contract",
            EntityId = contract.ContractId.ToString(),
            OldValue = oldStatus,
            NewValue = $"Submitted to {lawyer.FullName}"
        });

        await _db.SaveChangesAsync();

        // Notify the Lawyer
        var submitter = await _db.Users.FindAsync(_tenant.UserId);
        try
        {
            await _email.SendContractSubmittedAsync(
                lawyer.Email,
                lawyer.FullName,
                contract.Title,
                submitter?.FullName ?? "Staff");
        }
        catch { }

        return await GetContractResponseAsync(contractId);
    }

    // ── STEP 2: Lawyer reviews — passes to Admin or sends back ──
    public async Task<ApprovalResponse?> LawyerDecideAsync(
        Guid approvalId, LawyerDecideRequest req)
    {
        if (req.Decision != "ForwardToAdmin" && req.Decision != "RequestChanges")
            throw new InvalidOperationException(
                "Decision must be 'ForwardToAdmin' or 'RequestChanges'.");

        var approval = await _db.Approvals
            .Include(a => a.Contract)
            .FirstOrDefaultAsync(a => a.ApprovalId == approvalId
                                   && a.Contract.TenantId == _tenant.TenantId);

        if (approval == null) return null;

        if (approval.AssignedToUserId != _tenant.UserId)
            throw new InvalidOperationException(
                "Only the assigned Lawyer can review this contract.");

        if (approval.Status != "Pending")
            throw new InvalidOperationException(
                $"This review has already been decided: {approval.Status}");

        var oldStatus = approval.Status;
        approval.Comments = req.Comments;
        approval.DecidedAt = DateTime.UtcNow;

        var creator = await _db.Users
            .FindAsync(approval.Contract.CreatedByUserId);
        var lawyer = await _db.Users.FindAsync(_tenant.UserId);

        if (req.Decision == "RequestChanges")
        {
            // Send back to Staff with notes
            approval.Status = "RequestedChanges";
            approval.Contract.Status = "Rejected";
            approval.Contract.UpdatedAt = DateTime.UtcNow;

            _db.ApprovalHistory.Add(new ApprovalHistory
            {
                ApprovalId = approvalId,
                ActedByUserId = _tenant.UserId,
                FromStatus = oldStatus,
                ToStatus = "RequestedChanges",
                Remarks = req.Comments ?? "Changes requested"
            });

            // Notify Staff
            if (creator != null)
            {
                try
                {
                    await _email.SendContractRejectedAsync(
                        creator.Email,
                        creator.FullName,
                        approval.Contract.Title,
                        lawyer?.FullName ?? "Lawyer",
                        req.Comments);
                }
                catch { }
            }
        }
        else // ForwardToAdmin
        {
            approval.Status = "LawyerApproved";
            approval.Contract.Status = "LawyerApproved";
            approval.Contract.UpdatedAt = DateTime.UtcNow;

            _db.ApprovalHistory.Add(new ApprovalHistory
            {
                ApprovalId = approvalId,
                ActedByUserId = _tenant.UserId,
                FromStatus = oldStatus,
                ToStatus = "LawyerApproved",
                Remarks = req.Comments ?? "Forwarded to Admin for final approval"
            });

            // Create approval for EVERY admin in the firm
            var admins = await _db.Users
                .Where(u => u.TenantId == _tenant.TenantId
                         && u.Role == "Admin"
                         && u.IsActive
                         && !u.IsDeleted)
                .ToListAsync();

            foreach (var admin in admins)
            {
                var adminApproval = new Approval
                {
                    ContractId = approval.ContractId,
                    AssignedToUserId = admin.UserId,
                    RequestedByUserId = _tenant.UserId,
                    Status = "Pending",
                    Comments = $"Forwarded by {lawyer?.FullName} — ready for final approval"
                };

                _db.Approvals.Add(adminApproval);

                _db.ApprovalHistory.Add(new ApprovalHistory
                {
                    ApprovalId = adminApproval.ApprovalId,
                    ActedByUserId = _tenant.UserId,
                    FromStatus = "LawyerApproved",
                    ToStatus = "PendingAdminApproval",
                    Remarks = $"Auto-assigned to {admin.FullName} for final approval"
                });

                // Notify each admin
                try
                {
                    await _email.SendContractSubmittedAsync(
                        admin.Email,
                        admin.FullName,
                        approval.Contract.Title,
                        lawyer?.FullName ?? "Lawyer");
                }
                catch { }
            }

            if (!admins.Any())
                throw new InvalidOperationException(
                    "No active admins found in this firm to forward the contract to.");
        }

        _db.AuditLogs.Add(new AuditLog
        {
            TenantId = _tenant.TenantId,
            UserId = _tenant.UserId,
            Action = req.Decision,
            EntityType = "Approval",
            EntityId = approvalId.ToString(),
            OldValue = oldStatus,
            NewValue = req.Decision
        });

        await _db.SaveChangesAsync();
        return await GetApprovalByIdAsync(approvalId);
    }

    // ── STEP 3: Admin makes final decision ───────────────────
    public async Task<ApprovalResponse?> AdminDecideAsync(
        Guid approvalId, DecideApprovalRequest req)
    {
        if (req.Decision != "Approved" && req.Decision != "Rejected")
            throw new InvalidOperationException(
                "Decision must be 'Approved' or 'Rejected'.");

        var approval = await _db.Approvals
            .Include(a => a.Contract)
            .FirstOrDefaultAsync(a => a.ApprovalId == approvalId
                                   && a.Contract.TenantId == _tenant.TenantId);

        if (approval == null) return null;

        if (approval.AssignedToUserId != _tenant.UserId)
            throw new InvalidOperationException(
                "Only the assigned Admin can make the final decision.");

        if (approval.Status != "Pending")
            throw new InvalidOperationException(
                $"This approval has already been decided: {approval.Status}");

        var oldStatus = approval.Status;
        approval.Status = req.Decision;
        approval.Comments = req.Comments;
        approval.DecidedAt = DateTime.UtcNow;

        approval.Contract.Status = req.Decision;
        approval.Contract.UpdatedAt = DateTime.UtcNow;

        _db.ApprovalHistory.Add(new ApprovalHistory
        {
            ApprovalId = approvalId,
            ActedByUserId = _tenant.UserId,
            FromStatus = oldStatus,
            ToStatus = req.Decision,
            Remarks = req.Comments
        });

        // Notify the original contract creator (Staff)
        var creator = await _db.Users.FindAsync(approval.Contract.CreatedByUserId);
        var admin = await _db.Users.FindAsync(_tenant.UserId);

        if (creator != null && admin != null)
        {
            try
            {
                if (req.Decision == "Approved")
                    await _email.SendContractApprovedAsync(
                        creator.Email,
                        creator.FullName,
                        approval.Contract.Title,
                        admin.FullName);
                else
                    await _email.SendContractRejectedAsync(
                        creator.Email,
                        creator.FullName,
                        approval.Contract.Title,
                        admin.FullName,
                        req.Comments);
            }
            catch { }
        }

        _db.AuditLogs.Add(new AuditLog
        {
            TenantId = _tenant.TenantId,
            UserId = _tenant.UserId,
            Action = req.Decision,
            EntityType = "Approval",
            EntityId = approvalId.ToString(),
            OldValue = oldStatus,
            NewValue = req.Decision
        });

        await _db.SaveChangesAsync();
        return await GetApprovalByIdAsync(approvalId);
    }

    // ── GET ALL ──────────────────────────────────────────────
    public async Task<List<ApprovalResponse>> GetAllAsync()
    {
        var ids = await _db.Approvals
            .Where(a => a.Contract.TenantId == _tenant.TenantId)
            .Select(a => a.ApprovalId)
            .ToListAsync();

        var results = new List<ApprovalResponse>();
        foreach (var id in ids)
        {
            var r = await GetApprovalByIdAsync(id);
            if (r != null) results.Add(r);
        }
        return results;
    }

    // ── GET MY PENDING ───────────────────────────────────────
    public async Task<List<ApprovalResponse>> GetMyPendingAsync()
    {
        var ids = await _db.Approvals
            .Where(a => a.AssignedToUserId == _tenant.UserId
                     && a.Status == "Pending"
                     && a.Contract.TenantId == _tenant.TenantId)
            .Select(a => a.ApprovalId)
            .ToListAsync();

        var results = new List<ApprovalResponse>();
        foreach (var id in ids)
        {
            var r = await GetApprovalByIdAsync(id);
            if (r != null) results.Add(r);
        }
        return results;
    }

    // ── GET BY ID ────────────────────────────────────────────
    public async Task<ApprovalResponse?> GetApprovalByIdAsync(Guid approvalId)
    {
        var approval = await _db.Approvals
            .Include(a => a.Contract)
            .Include(a => a.AssignedToUser)
            .Include(a => a.RequestedByUser)
            .Include(a => a.History)
                .ThenInclude(h => h.ActedByUser)
            .FirstOrDefaultAsync(a => a.ApprovalId == approvalId
                                   && a.Contract.TenantId == _tenant.TenantId);

        if (approval == null) return null;

        return new ApprovalResponse(
            approval.ApprovalId,
            approval.ContractId,
            approval.Contract.Title,
            approval.AssignedToUser.FullName,
            approval.RequestedByUser.FullName,
            approval.Status,
            approval.Comments,
            approval.DecidedAt,
            approval.CreatedAt,
            approval.History
                .OrderBy(h => h.ChangedAt)
                .Select(h => new ApprovalHistoryResponse(
                    h.FromStatus,
                    h.ToStatus,
                    h.ActedByUser.FullName,
                    h.Remarks,
                    h.ChangedAt))
                .ToList()
        );
    }

    private async Task<ContractResponse?> GetContractResponseAsync(Guid contractId)
    {
        return await _db.Contracts
            .Where(c => c.ContractId == contractId)
            .Select(c => new ContractResponse(
                c.ContractId, c.TenantId, c.Title, c.ContractType,
                c.Status, c.PartyOneName, c.PartyOneEmail,
                c.PartyTwoName, c.PartyTwoEmail, c.Content,
                c.StartDate, c.ExpiryDate, c.SignedDate,
                c.Versions.Count, c.CreatedByUser.FullName,
                c.CreatedAt, c.UpdatedAt))
            .FirstOrDefaultAsync();
    }
    // ── GET STAFF CONTRACT STATUS VIEW ───────────────────────
    public async Task<List<StaffContractStatusResponse>> GetMySubmittedContractsAsync()
    {
        var contracts = await _db.Contracts
            .Where(c => c.TenantId == _tenant.TenantId
                     && c.CreatedByUserId == _tenant.UserId
                     && !c.IsDeleted)
            .Include(c => c.Approvals)
                .ThenInclude(a => a.AssignedToUser)
            .Include(c => c.Approvals)
                .ThenInclude(a => a.History)
                    .ThenInclude(h => h.ActedByUser)
            .OrderByDescending(c => c.UpdatedAt)
            .ToListAsync();

        return contracts.Select(c =>
        {
            // Get the latest approval record for this contract
            var latestApproval = c.Approvals
                .OrderByDescending(a => a.CreatedAt)
                .FirstOrDefault();

            // Get all unique reviewers across all approvals
            var reviewers = c.Approvals
                .Select(a => a.AssignedToUser.FullName)
                .Distinct()
                .ToList();

            // Get the latest feedback comment (rejection or change request)
            var latestFeedback = c.Approvals
                .Where(a => a.Comments != null &&
                           (a.Status == "RequestedChanges" || a.Status == "Rejected"))
                .OrderByDescending(a => a.DecidedAt)
                .Select(a => a.Comments)
                .FirstOrDefault();

            // Build timeline from all history entries across all approvals
            var timeline = c.Approvals
                .SelectMany(a => a.History)
                .OrderBy(h => h.ChangedAt)
                .Select(h => new ApprovalHistoryResponse(
                    h.FromStatus,
                    h.ToStatus,
                    h.ActedByUser.FullName,
                    h.Remarks,
                    h.ChangedAt))
                .ToList();

            return new StaffContractStatusResponse(
                c.ContractId,
                c.Title,
                c.ContractType,
                c.Status,
                reviewers,
                latestFeedback,
                timeline,
                c.CreatedAt,
                c.UpdatedAt
            );
        }).ToList();
    }
}