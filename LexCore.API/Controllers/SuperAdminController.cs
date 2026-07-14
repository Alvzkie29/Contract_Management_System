using LexCore.API.Data;
using LexCore.API.DTOs;
using LexCore.API.Helpers;
using LexCore.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LexCore.API.Controllers;

[ApiController]
[Route("api/superadmin")]
public class SuperAdminController : ControllerBase
{
    private readonly AppDbContext _db;

    public SuperAdminController(AppDbContext db)
    {
        _db = db;
    }

    private static string GenerateFirmCode(string slug)
    {
        // Split by hyphen, take first letter of each word, uppercase, pad/trim to 6
        var words = slug.Split('-', StringSplitOptions.RemoveEmptyEntries);
        var code = string.Concat(words.Select(w => w[0])).ToUpper();

        // If fewer than 6 chars, pad with consonants from the longest word
        if (code.Length < 6)
        {
            var longest = words.OrderByDescending(w => w.Length).First();
            var consonants = longest
                .Where(c => !"aeiou".Contains(char.ToLower(c)))
                .Select(c => char.ToUpper(c))
                .ToList();

            foreach (var c in consonants)
            {
                if (code.Length >= 6) break;
                if (!code.Contains(c)) code += c;
            }
        }

        return code.Length > 6 ? code[..6] : code.PadRight(6, 'X');
    }

    // ── Auth guard helper ─────────────────────────────────────
    private bool IsSuperAdmin =>
        User.Claims.Any(c => c.Type == System.Security.Claims.ClaimTypes.Role
                          && c.Value == "SuperAdmin");

    // ── LOGIN ─────────────────────────────────────────────────
    [HttpPost("auth/login")]
    public async Task<IActionResult> Login(
        [FromBody] SuperAdminLoginRequest req,
        [FromServices] JwtHelper jwt)
    {
        var admin = await _db.SuperAdmins
            .FirstOrDefaultAsync(a => a.Email == req.Email && a.IsActive);

        if (admin == null || !BCrypt.Net.BCrypt.Verify(req.Password, admin.PasswordHash))
            return Unauthorized(new { message = "Invalid credentials." });

        var token = jwt.GenerateSuperAdminToken(admin);
        return Ok(new { token, admin.FullName, admin.Email });
    }

    // ── GET ALL TENANTS ───────────────────────────────────────
    [HttpGet("tenants")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> GetTenants()
    {
        var tenants = await _db.Tenants
            .OrderByDescending(t => t.CreatedAt)
            .Select(t => new
            {
                t.TenantId,
                t.Name,
                t.Slug,
                t.FirmCode,
                t.ContactEmail,
                t.ContactPhone,
                t.Address,
                t.SubscriptionPlan,
                t.IsActive,
                t.CreatedAt,
                UserCount = t.Users.Count(u => !u.IsDeleted)
            })
            .ToListAsync();

        return Ok(tenants);
    }

    // ── GET SINGLE TENANT ─────────────────────────────────────
    [HttpGet("tenants/{id:guid}")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> GetTenant(Guid id)
    {
        var tenant = await _db.Tenants
            .Where(t => t.TenantId == id)
            .Select(t => new
            {
                t.TenantId,
                t.Name,
                t.Slug,
                t.FirmCode,
                t.ContactEmail,
                t.ContactPhone,
                t.Address,
                t.SubscriptionPlan,
                t.IsActive,
                t.CreatedAt,
                t.UpdatedAt,
                Users = t.Users
                    .Where(u => !u.IsDeleted)
                    .Select(u => new
                    {
                        u.UserId,
                        u.FullName,
                        u.Email,
                        u.Role,
                        u.IsActive,
                        u.CreatedAt
                    }).ToList(),
                Specializations = t.TenantSpecializations
                    .Select(ts => ts.LawSpecialization.Name)
                    .ToList()
            })
            .FirstOrDefaultAsync();

        if (tenant == null) return NotFound();
        return Ok(tenant);
    }

    [HttpPost("tenants")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> CreateTenant(CreateTenantRequest req)
    {
        var slugExists = await _db.Tenants.AnyAsync(t => t.Slug == req.Slug.ToLower().Trim());
        if (slugExists)
            return Conflict(new { message = "A firm with this slug already exists." });

        // Generate and check uniqueness of firm code
        var firmCode = GenerateFirmCode(req.Slug);
        var codeExists = await _db.Tenants.AnyAsync(t => t.FirmCode == firmCode);
        if (codeExists)
            return Conflict(new { message = $"Generated firm code '{firmCode}' already exists. Please use a different slug." });

        var (pwValid, pwMessage) = PasswordValidator.Validate(req.AdminPassword, strict: true);
        if (!pwValid)
            return BadRequest(new { message = $"Admin password: {pwMessage}" });

        var tenant = new Tenant
        {
            Name = req.Name.Trim(),
            Slug = req.Slug.ToLower().Trim(),
            FirmCode = firmCode,
            ContactEmail = req.ContactEmail.ToLower().Trim(),
            ContactPhone = req.ContactPhone?.Trim(),
            Address = req.Address?.Trim(),
            SubscriptionPlan = req.SubscriptionPlan ?? "Basic",
            IsActive = true
        };

        _db.Tenants.Add(tenant);

        var admin = new User
        {
            TenantId = tenant.TenantId,
            FullName = req.AdminFullName.Trim(),
            Email = req.AdminEmail.ToLower().Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.AdminPassword),
            Role = "Admin",
            IsActive = true
        };

        _db.Users.Add(admin);
        await _db.SaveChangesAsync();

        return Ok(new
        {
            tenant.TenantId,
            tenant.Name,
            tenant.Slug,
            tenant.FirmCode,
            AdminEmail = admin.Email,
            message = $"Firm '{tenant.Name}' created. Firm Code: {firmCode}"
        });
    }

    // ── CREATE USER FOR EXISTING TENANT ───────────────────────
    [HttpPost("users")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> CreateUser(SuperAdminCreateUserRequest req)
    {
        var tenant = await _db.Tenants.FindAsync(req.TenantId);
        if (tenant == null)
            return BadRequest(new { message = "Firm not found." });

        var validRoles = new[] { "Admin", "Lawyer", "Staff" };
        if (!validRoles.Contains(req.Role))
            return BadRequest(new { message = "Invalid role. Must be Admin, Lawyer, or Staff." });

        var exists = await _db.Users.AnyAsync(u =>
            u.Email == req.Email.ToLower().Trim() &&
            u.TenantId == req.TenantId &&
            !u.IsDeleted);
        if (exists)
            return Conflict(new { message = "Email already registered for this firm." });

        var (pwValid, pwMessage) = PasswordValidator.Validate(req.Password, strict: true);
        if (!pwValid)
            return BadRequest(new { message = pwMessage });

        var user = new User
        {
            TenantId = req.TenantId,
            FullName = req.FullName.Trim(),
            Email = req.Email.ToLower().Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password),
            Role = req.Role,
            IsActive = true
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return Ok(new
        {
            user.UserId,
            user.FullName,
            user.Email,
            user.Role,
            TenantName = tenant.Name,
            message = $"User {user.FullName} created as {user.Role} for {tenant.Name}."
        });
    }

    // ── GET USERS FOR A TENANT ────────────────────────────────
    [HttpGet("tenants/{id:guid}/users")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> GetTenantUsers(Guid id)
    {
        var users = await _db.Users
            .Where(u => u.TenantId == id && !u.IsDeleted)
            .OrderBy(u => u.Role)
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

    // ── TOGGLE TENANT ACTIVE STATUS ───────────────────────────
    [HttpPatch("tenants/{id:guid}/toggle")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> ToggleTenant(Guid id)
    {
        var tenant = await _db.Tenants
            .Include(t => t.Users)
            .FirstOrDefaultAsync(t => t.TenantId == id);

        if (tenant == null) return NotFound();

        tenant.IsActive = !tenant.IsActive;
        tenant.UpdatedAt = DateTime.UtcNow;

        // Deactivate or reactivate all users in the firm
        foreach (var user in tenant.Users.Where(u => !u.IsDeleted))
        {
            user.IsActive = tenant.IsActive;
            user.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();

        return Ok(new
        {
            message = tenant.IsActive
                ? $"{tenant.Name} has been activated. All users reactivated."
                : $"{tenant.Name} has been deactivated. All users deactivated.",
            isActive = tenant.IsActive
        });
    }

    // ── DELETE USER (soft) ────────────────────────────────────
    [HttpDelete("users/{userId:guid}")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> DeleteUser(Guid userId)
    {
        var user = await _db.Users.FindAsync(userId);
        if (user == null) return NotFound();

        user.IsDeleted = true;
        user.IsActive = false;
        user.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(new { message = $"{user.FullName} has been removed." });
    }
}