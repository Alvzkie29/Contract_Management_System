using LexCore.API.DTOs;
using LexCore.API.Interfaces;
using LexCore.API.Services;
using Microsoft.AspNetCore.Mvc;

namespace LexCore.API.Controllers;

public class ApprovalsController : BaseController
{
    private readonly ApprovalService _service;

    public ApprovalsController(ITenantContext tenant, ApprovalService service)
        : base(tenant)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
        => Ok(await _service.GetAllAsync());

    [HttpGet("my-pending")]
    public async Task<IActionResult> GetMyPending()
        => Ok(await _service.GetMyPendingAsync());

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var result = await _service.GetApprovalByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    // Lawyer decides — ForwardToAdmin or RequestChanges
    [HttpPatch("{id:guid}/lawyer-decide")]
    public async Task<IActionResult> LawyerDecide(Guid id, LawyerDecideRequest req)
    {
        if (!IsLawyer)
            return ForbidRole("Lawyer");
        try
        {
            var result = await _service.LawyerDecideAsync(id, req);
            return result is null ? NotFound() : Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // Admin makes final decision — Approved or Rejected
    [HttpPatch("{id:guid}/admin-decide")]
    public async Task<IActionResult> AdminDecide(Guid id, DecideApprovalRequest req)
    {
        if (!IsAdmin)
            return ForbidRole("Admin");
        try
        {
            var result = await _service.AdminDecideAsync(id, req);
            return result is null ? NotFound() : Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
    [HttpGet("my-submissions")]
    public async Task<IActionResult> GetMySubmissions()
    {
        if (!IsStaff)
            return ForbidRole("Staff");
        return Ok(await _service.GetMySubmittedContractsAsync());
    }
}