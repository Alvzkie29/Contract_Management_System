using LexCore.API.Data;
using LexCore.API.Interfaces;
using LexCore.API.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LexCore.API.Controllers;

[Route("api/tenant")]
public class TenantSettingsController : BaseController
{
    private readonly AppDbContext _db;
    private readonly CloudinaryService _cloudinary;

    public TenantSettingsController(
        ITenantContext tenant,
        AppDbContext db,
        CloudinaryService cloudinary)
        : base(tenant)
    {
        _db = db;
        _cloudinary = cloudinary;
    }

    [HttpGet("profile")]
    public async Task<IActionResult> GetProfile()
    {
        var tenant = await _db.Tenants
            .Where(t => t.TenantId == Tenant.TenantId)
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
                t.SubscriptionPlan,
                Specializations = t.TenantSpecializations
                    .Select(ts => new
                    {
                        ts.LawSpecialization.SpecializationId,
                        ts.LawSpecialization.Name
                    }).ToList()
            })
            .FirstOrDefaultAsync();

        if (tenant == null) return NotFound();
        return Ok(tenant);
    }

    [HttpPost("upload-logo")]
    public async Task<IActionResult> UploadLogo(IFormFile file)
    {
        if (!IsAdmin) return ForbidRole("Admin");
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "No file provided." });

        var tenant = await _db.Tenants.FindAsync(Tenant.TenantId);
        if (tenant == null) return NotFound();

        // Delete old logo if exists
        if (!string.IsNullOrEmpty(tenant.LogoPublicId))
            await _cloudinary.DeleteImageAsync(tenant.LogoPublicId);

        var (url, publicId) = await _cloudinary.UploadImageAsync(
            file, $"lexcore/firms/{tenant.Slug}/logo");

        tenant.LogoUrl = url;
        tenant.LogoPublicId = publicId;
        tenant.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(new { logoUrl = url });
    }

    [HttpPost("upload-cover")]
    public async Task<IActionResult> UploadCover(IFormFile file)
    {
        if (!IsAdmin) return ForbidRole("Admin");
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "No file provided." });

        var tenant = await _db.Tenants.FindAsync(Tenant.TenantId);
        if (tenant == null) return NotFound();

        // Delete old cover if exists
        if (!string.IsNullOrEmpty(tenant.CoverPublicId))
            await _cloudinary.DeleteImageAsync(tenant.CoverPublicId);

        var (url, publicId) = await _cloudinary.UploadImageAsync(
            file, $"lexcore/firms/{tenant.Slug}/cover");

        tenant.CoverPhotoUrl = url;
        tenant.CoverPublicId = publicId;
        tenant.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(new { coverPhotoUrl = url });
    }
}