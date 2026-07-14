using LexCore.API.Data;
using LexCore.API.DTOs;
using LexCore.API.Interfaces;
using LexCore.API.Models;
using LexCore.API.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LexCore.API.Controllers;

public class ContractsController : BaseController
{
    private readonly ContractService _service;
    private readonly ApprovalService _approvalService;
    private readonly PdfService _pdfService;
    private readonly AppDbContext _db;
    public ContractsController(
    ITenantContext tenant,
    ContractService service,
    ApprovalService approvalService,
    PdfService pdfService,
    AppDbContext db)
    : base(tenant)
    {
        _service = service;
        _approvalService = approvalService;
        _pdfService = pdfService;
        _db = db;
    }

    [HttpPost("{id:guid}/submit")]
    public async Task<IActionResult> Submit(Guid id, SubmitContractRequest req)
    {
        if (!IsStaff && !IsAdmin)
            return ForbidRole("Staff");

        try
        {
            var result = await _approvalService.SubmitContractAsync(id, req.AssignedLawyerId);
            return result is null ? NotFound() : Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
        => Ok(await _service.GetAllAsync());

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateContractRequest req)
    {
        var result = await _service.CreateAsync(req);
        return CreatedAtAction(nameof(GetById), new { id = result.ContractId }, result);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, UpdateContractRequest req)
    {
        try
        {
            var result = await _service.UpdateAsync(id, req);
            return result is null ? NotFound() : Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var deleted = await _service.DeleteAsync(id);
        return deleted ? NoContent() : NotFound();
    }

    [HttpGet("{id:guid}/versions")]
    public async Task<IActionResult> GetVersions(Guid id)
        => Ok(await _service.GetVersionsAsync(id));

    [HttpPatch("{id:guid}/status")]
    public async Task<IActionResult> ChangeStatus(Guid id, [FromBody] string newStatus)
    {
        var validStatuses = new[] { "Draft", "Submitted", "UnderReview", "Approved", "Rejected", "Expired", "Archived" };
        if (!validStatuses.Contains(newStatus))
            return BadRequest(new { message = "Invalid status value." });

        var result = await _service.ChangeStatusAsync(id, newStatus);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost("{id:guid}/renew")]
    public async Task<IActionResult> Renew(Guid id, RenewContractRequest req)
    {
        if (!IsAdmin && !IsLawyer)
            return ForbidRole("Admin or Lawyer");

        var original = await _db.Contracts
            .FirstOrDefaultAsync(c => c.ContractId == id
                                   && c.TenantId == Tenant.TenantId
                                   && !c.IsDeleted);

        if (original == null) return NotFound();

        if (original.Status != "Expired")
            return BadRequest(new { message = "Only expired contracts can be renewed." });

        // Create a new contract based on the original
        var renewed = new Contract
        {
            TenantId = Tenant.TenantId,
            CreatedByUserId = Tenant.UserId,
            TemplateId = original.TemplateId,
            Title = $"{original.Title} (Renewed)",
            ContractType = original.ContractType,
            Status = "Draft",
            PartyOneName = original.PartyOneName,
            PartyOneEmail = original.PartyOneEmail,
            PartyTwoName = original.PartyTwoName,
            PartyTwoEmail = original.PartyTwoEmail,
            Content = original.Content,
            StartDate = req.NewStartDate,
            ExpiryDate = req.NewExpiryDate
        };

        _db.Contracts.Add(renewed);

        // Version 1 of the renewed contract
        _db.ContractVersions.Add(new ContractVersion
        {
            ContractId = renewed.ContractId,
            EditedByUserId = Tenant.UserId,
            VersionNumber = 1,
            ContentSnapshot = original.Content ?? string.Empty,
            ChangeNote = $"Renewed from contract: {original.Title}"
        });

        _db.AuditLogs.Add(new AuditLog
        {
            TenantId = Tenant.TenantId,
            UserId = Tenant.UserId,
            Action = "Renewed",
            EntityType = "Contract",
            EntityId = original.ContractId.ToString(),
            OldValue = original.Title,
            NewValue = renewed.Title
        });

        await _db.SaveChangesAsync();

        return Ok(new
        {
            renewed.ContractId,
            renewed.Title,
            renewed.Status,
            message = "Contract renewed successfully. The new contract is in Draft status."
        });
    }

    [HttpGet("{id:guid}/pdf")]
    public async Task<IActionResult> DownloadPdf(Guid id)
    {
        var contract = await _db.Contracts
            .FirstOrDefaultAsync(c => c.ContractId == id
                                   && c.TenantId == Tenant.TenantId
                                   && !c.IsDeleted);

        if (contract == null) return NotFound();

        var tenant = await _db.Tenants
            .FirstOrDefaultAsync(t => t.TenantId == Tenant.TenantId);

        var firmName = tenant?.Name ?? "Law Firm";

        var pdfBytes = _pdfService.GenerateContractPdf(contract, firmName);
        var safeTitle = contract.Title.Replace(" ", "_");

        return File(pdfBytes, "application/pdf", $"{safeTitle}.pdf");
    }
}