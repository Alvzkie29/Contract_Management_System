using LexCore.API.Data;
using LexCore.API.DTOs;
using LexCore.API.Interfaces;
using LexCore.API.Models;
using LexCore.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LexCore.API.Controllers;

[ApiController]
[Route("api/public")]
public class PublicController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IClientContext _client;
    private readonly EmailService _email;
    private readonly ITenantContext _tenant;

    public PublicController(AppDbContext db, IClientContext client, EmailService email, ITenantContext tenant)
    {
        _db = db;
        _client = client;
        _email = email;
        _tenant = tenant;
    }

    // ── BROWSE FIRMS (no auth) ───────────────────────────────
    [HttpGet("firms")]
    [AllowAnonymous]
    public async Task<IActionResult> GetFirms([FromQuery] int? specializationId)
    {
        var query = _db.Tenants
            .Where(t => t.IsActive)
            .AsQueryable();

        if (specializationId.HasValue)
            query = query.Where(t =>
                t.TenantSpecializations.Any(ts =>
                    ts.SpecializationId == specializationId.Value));

        var firms = await query
            .Select(t => new
            {
                t.TenantId,
                t.Name,
                t.Slug,
                t.ContactEmail,
                t.ContactPhone,
                t.Address,
                t.LogoUrl,
                t.CoverPhotoUrl,
                Specializations = t.TenantSpecializations
                    .Select(ts => new
                    {
                        ts.LawSpecialization.SpecializationId,
                        ts.LawSpecialization.Name
                    }).ToList()
            })
            .ToListAsync();

        return Ok(firms);
    }

    // ── GET ONE FIRM (no auth) ───────────────────────────────
    [HttpGet("firms/{slug}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetFirmBySlug(string slug)
    {
        var firm = await _db.Tenants
            .Where(t => t.Slug == slug && t.IsActive)
            .Select(t => new
            {
                t.TenantId,
                t.Name,
                t.Slug,
                t.ContactEmail,
                t.ContactPhone,
                t.Address,
                t.LogoUrl,
                t.CoverPhotoUrl,
                Specializations = t.TenantSpecializations
                    .Select(ts => new
                    {
                        ts.LawSpecialization.SpecializationId,
                        ts.LawSpecialization.Name,
                        ts.LawSpecialization.Description
                    }).ToList(),
                LawyerCount = t.Users
                    .Count(u => u.Role == "Lawyer" && u.IsActive && !u.IsDeleted)
            })
            .FirstOrDefaultAsync();

        if (firm == null) return NotFound(new { message = "Law firm not found." });
        return Ok(firm);
    }

    // ── GET ALL SPECIALIZATIONS (no auth, for filter dropdown) ──
    [HttpGet("specializations")]
    [AllowAnonymous]
    public async Task<IActionResult> GetSpecializations()
    {
        var specs = await _db.LawSpecializations
            .Select(s => new { s.SpecializationId, s.Name, s.Description })
            .ToListAsync();

        return Ok(specs);
    }

    // ── SUBMIT INQUIRY (client auth required) ────────────────
    [HttpPost("firms/{slug}/inquiries")]
    [Authorize]
    public async Task<IActionResult> SubmitInquiry(string slug, SubmitInquiryRequest req)
    {
        // Must be a logged-in client, not a firm user
        if (!_client.IsAuthenticated)
            return Unauthorized(new { message = "Please log in as a client to submit an inquiry." });

        var firm = await _db.Tenants
            .FirstOrDefaultAsync(t => t.Slug == slug && t.IsActive);

        if (firm == null)
            return NotFound(new { message = "Law firm not found." });

        var inquiry = new ClientInquiry
        {
            TenantId = firm.TenantId,
            ClientId = _client.ClientId,
            ClientName = req.Subject, // pulled from profile at display time
            ClientEmail = string.Empty, // resolved from ClientId
            Subject = req.Subject,
            Message = req.Message,
            Status = "New"
        };

        // Pull client details to fill denormalized fields
        var client = await _db.Clients.FindAsync(_client.ClientId);
        if (client == null)
            return Unauthorized(new { message = "Client account not found." });

        inquiry.ClientName = client.FullName;
        inquiry.ClientEmail = client.Email;
        inquiry.ClientPhone = client.Phone;

        _db.ClientInquiries.Add(inquiry);
        await _db.SaveChangesAsync();
        // Notify all firm admins of the new inquiry
        var firmAdmins = await _db.Users
            .Where(u => u.TenantId == firm.TenantId
                     && u.Role == "Admin"
                     && u.IsActive
                     && !u.IsDeleted)
            .ToListAsync();

        foreach (var admin in firmAdmins)
        {
            try
            {
                await _email.SendInquiryReceivedToFirmAsync(
                admin.Email,
                admin.FullName,
                client.FullName,
                inquiry.Subject,
                firm.Name);
            }
            catch { }
        }

        // Confirm receipt to the client
        try
        {
            await _email.SendInquiryConfirmationToClientAsync(
            client.Email,
            client.FullName,
            inquiry.Subject,
            firm.Name);
        }
        catch { }

        return Ok(new
        {
            inquiry.InquiryId,
            inquiry.Subject,
            inquiry.Status,
            FirmName = firm.Name,
            inquiry.CreatedAt,
            message = "Your inquiry has been sent. The firm will be in touch soon."
        });
    }

    // ── VIEW OWN INQUIRIES (client auth required) ────────────
    [HttpGet("my-inquiries")]
    [Authorize]
    public async Task<IActionResult> GetMyInquiries()
    {
        if (!_client.IsAuthenticated)
            return Unauthorized(new { message = "Please log in as a client." });

        var inquiries = await _db.ClientInquiries
            .Where(i => i.ClientId == _client.ClientId)
            .OrderByDescending(i => i.CreatedAt)
            .Select(i => new
            {
                i.InquiryId,
                i.Subject,
                i.Message,
                i.Status,
                i.CreatedAt,
                i.RespondedAt,
                FirmName = i.Tenant.Name,
                FirmSlug = i.Tenant.Slug,
                AssignedLawyer = i.AssignedLawyerId != null
                    ? i.Tenant.Users
                        .Where(u => u.UserId == i.AssignedLawyerId)
                        .Select(u => u.FullName)
                        .FirstOrDefault()
                    : null
            })
            .ToListAsync();

        return Ok(inquiries);
    }

    // GET /api/public/inquiries — Admin sees all firm inquiries
    [HttpGet("inquiries")]
    [Authorize]
    public async Task<IActionResult> GetFirmInquiries()
    {
        if (!_tenant.IsAuthenticated)
            return Unauthorized();

        var inquiries = await _db.ClientInquiries
            .Where(i => i.TenantId == _tenant.TenantId)
            .OrderByDescending(i => i.CreatedAt)
            .Select(i => new
            {
                i.InquiryId,
                i.ClientName,
                i.ClientEmail,
                i.ClientPhone,
                i.Subject,
                i.Message,
                i.Status,
                i.AssignedLawyerId,
                i.AssignedAt,
                i.AdminNotes,
                i.CreatedAt,
                AssignedLawyerName = i.AssignedLawyerId != null
                    ? _db.Users
                        .Where(u => u.UserId == i.AssignedLawyerId)
                        .Select(u => u.FullName)
                        .FirstOrDefault()
                    : null
            })
            .ToListAsync();

        return Ok(inquiries);
    }

    // PATCH /api/public/inquiries/{id}/assign — Admin assigns a lawyer
    [HttpPatch("inquiries/{id:guid}/assign")]
    [Authorize]
    public async Task<IActionResult> AssignInquiry(Guid id, [FromBody] AssignInquiryRequest req)
    {
        if (!_tenant.IsAuthenticated)
            return Unauthorized();

        var inquiry = await _db.ClientInquiries
            .FirstOrDefaultAsync(i => i.InquiryId == id
                                   && i.TenantId == _tenant.TenantId);

        if (inquiry == null) return NotFound();

        // Verify the lawyer belongs to this tenant
        var lawyer = await _db.Users
            .FirstOrDefaultAsync(u => u.UserId == req.LawyerId
                                   && u.TenantId == _tenant.TenantId
                                   && u.Role == "Lawyer"
                                   && !u.IsDeleted);

        if (lawyer == null)
            return BadRequest(new { message = "Lawyer not found in this firm." });

        inquiry.AssignedLawyerId = req.LawyerId;
        inquiry.AssignedAt = DateTime.UtcNow;
        inquiry.AdminNotes = req.AdminNotes;
        inquiry.Status = "Read";

        await _db.SaveChangesAsync();

        return Ok(new { message = $"Inquiry assigned to {lawyer.FullName}." });
    }
}