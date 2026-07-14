using LexCore.API.Data;
using LexCore.API.DTOs;
using LexCore.API.Helpers;
using LexCore.API.Interfaces;
using LexCore.API.Models;
using LexCore.API.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LexCore.API.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly JwtHelper _jwt;
    private readonly EmailService _email;
    private readonly RecaptchaService _recaptcha;
    private readonly IConfiguration _config;

    public AuthController(AppDbContext db, JwtHelper jwt, EmailService email, RecaptchaService recaptcha, IConfiguration config)
    {
        _db = db;
        _jwt = jwt;
        _email = email;
        _recaptcha = recaptcha;
        _config = config;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterRequest req)
    {
        // reCAPTCHA verification
        if (string.IsNullOrWhiteSpace(req.RecaptchaToken) ||
            !await _recaptcha.VerifyAsync(req.RecaptchaToken))
            return BadRequest(new { message = "reCAPTCHA verification failed. Please try again." });

        // Input validation
        if (string.IsNullOrWhiteSpace(req.FullName) || req.FullName.Trim().Length < 2)
            return BadRequest(new { message = "Full name must be at least 2 characters." });

        if (string.IsNullOrWhiteSpace(req.Email) || !req.Email.Contains('@'))
            return BadRequest(new { message = "A valid email address is required." });

        // Password validation — strict for firm users
        var (pwValid, pwMessage) = PasswordValidator.Validate(req.Password, strict: true);
        if (!pwValid)
            return BadRequest(new { message = pwMessage });

        // Valid roles only
        var validRoles = new[] { "Admin", "Lawyer", "Staff" };
        if (!validRoles.Contains(req.Role))
            return BadRequest(new { message = "Invalid role specified." });

        var tenant = await _db.Tenants.FindAsync(req.TenantId);
        if (tenant == null)
            return BadRequest(new { message = "Firm not found. Check your Firm ID." });

        var exists = await _db.Users.AnyAsync(u =>
            u.Email == req.Email.ToLower().Trim() &&
            u.TenantId == req.TenantId &&
            !u.IsDeleted);
        if (exists)
            return Conflict(new { message = "Email already registered for this firm." });

        var user = new User
        {
            TenantId = req.TenantId,
            FullName = req.FullName.Trim(),
            Email = req.Email.ToLower().Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password),
            Role = req.Role
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        var token = _jwt.GenerateToken(user);
        return Ok(new AuthResponse(token, user.FullName, user.Email, user.Role, user.TenantId, false));
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.RecaptchaToken) ||
            !await _recaptcha.VerifyAsync(req.RecaptchaToken))
            return BadRequest(new { message = "reCAPTCHA verification failed. Please try again." });

        // Resolve FirmCode → TenantId
        var tenant = await _db.Tenants.FirstOrDefaultAsync(t =>
            t.FirmCode == req.FirmCode.ToUpper().Trim() && t.IsActive);

        if (tenant == null)
            return Unauthorized(new { message = "Invalid credentials. Please check your Firm Code, email, and password." });

        var user = await _db.Users
            .Include(u => u.TwoFactorAuth)
            .FirstOrDefaultAsync(u =>
                u.Email == req.Email.ToLower().Trim() &&
                u.TenantId == tenant.TenantId &&
                !u.IsDeleted &&
                u.IsActive);

        if (user == null || !BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash))
            return Unauthorized(new { message = "Invalid credentials. Please check your Firm Code, email, and password." });

        if (user.TwoFactorAuth?.IsEnabled == true)
        {
            var code = System.Security.Cryptography.RandomNumberGenerator
                .GetInt32(100000, 999999).ToString();
            var existingCodes = _db.OtpCodes.Where(o => o.UserId == user.UserId && !o.IsUsed);
            _db.OtpCodes.RemoveRange(existingCodes);

            _db.OtpCodes.Add(new Models.OtpCode
            {
                UserId = user.UserId,
                Code = code,
                ExpiresAt = DateTime.UtcNow.AddMinutes(10)
            });
            await _db.SaveChangesAsync();

            try { await _email.SendOtpEmailAsync(user.Email, user.FullName, code); }
            catch { }

            return Ok(new AuthResponse("", user.FullName, user.Email,
                user.Role, user.TenantId, Requires2FA: true));
        }

        var jwtToken = _jwt.GenerateToken(user);
        return Ok(new AuthResponse(jwtToken, user.FullName, user.Email,
            user.Role, user.TenantId, false));
    }

    [HttpPost("verify-2fa")]
    public async Task<IActionResult> Verify2FA(Verify2FARequest req)
    {
        var tenant = await _db.Tenants.FirstOrDefaultAsync(t =>
            t.FirmCode == req.FirmCode.ToUpper().Trim() && t.IsActive);

        if (tenant == null)
            return Unauthorized(new { message = "Invalid request." });

        var user = await _db.Users.FirstOrDefaultAsync(u =>
            u.Email == req.Email.ToLower().Trim() &&
            u.TenantId == tenant.TenantId &&
            !u.IsDeleted &&
            u.IsActive);

        if (user == null)
            return Unauthorized(new { message = "Invalid request." });

        var otp = await _db.OtpCodes
            .Where(o => o.UserId == user.UserId
                     && o.Code == req.Code
                     && !o.IsUsed
                     && o.ExpiresAt > DateTime.UtcNow)
            .FirstOrDefaultAsync();

        if (otp == null)
            return Unauthorized(new { message = "Invalid or expired code. Please request a new one." });

        otp.IsUsed = true;

        var twoFA = await _db.TwoFactorAuth
            .FirstOrDefaultAsync(t => t.UserId == user.UserId);
        if (twoFA != null)
            twoFA.LastUsedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        var token = _jwt.GenerateToken(user);
        return Ok(new AuthResponse(token, user.FullName, user.Email,
            user.Role, user.TenantId, false));
    }

    [HttpPost("toggle-2fa")]
    [Microsoft.AspNetCore.Authorization.Authorize]
    public async Task<IActionResult> Toggle2FA(
        Enable2FARequest req,
        [FromServices] ITenantContext tenant)
    {
        var user = await _db.Users
            .Include(u => u.TwoFactorAuth)
            .FirstOrDefaultAsync(u => u.UserId == tenant.UserId);

        if (user == null) return NotFound();

        if (user.TwoFactorAuth == null)
        {
            _db.TwoFactorAuth.Add(new Models.TwoFactorAuth
            {
                UserId = user.UserId,
                SecretKey = Guid.NewGuid().ToString(),
                IsEnabled = req.Enable
            });
        }
        else
        {
            user.TwoFactorAuth.IsEnabled = req.Enable;
        }

        _db.AuditLogs.Add(new Models.AuditLog
        {
            TenantId = tenant.TenantId,
            UserId = tenant.UserId,
            Action = req.Enable ? "2FAEnabled" : "2FADisabled",
            EntityType = "User",
            EntityId = user.UserId.ToString()
        });

        await _db.SaveChangesAsync();
        return Ok(new
        {
            message = req.Enable
                ? "Two-factor authentication enabled."
                : "Two-factor authentication disabled.",
            isEnabled = req.Enable
        });
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest req)
    {
        const string genericResponse = "If an account exists with that email, a reset link has been sent.";

        // Resolve FirmCode → TenantId
        var tenant = await _db.Tenants.FirstOrDefaultAsync(t =>
            t.FirmCode == req.FirmCode.ToUpper().Trim() && t.IsActive);

        if (tenant == null)
            return Ok(new { message = genericResponse });

        var user = await _db.Users.FirstOrDefaultAsync(u =>
            u.Email == req.Email.ToLower().Trim() &&
            u.TenantId == tenant.TenantId &&
            !u.IsDeleted &&
            u.IsActive);

        if (user == null)
            return Ok(new { message = genericResponse });

        var token = Convert.ToHexString(
            System.Security.Cryptography.RandomNumberGenerator.GetBytes(32));

        user.PasswordResetToken = token;
        user.PasswordResetTokenExpiresAt = DateTime.UtcNow.AddMinutes(30);
        await _db.SaveChangesAsync();

        var frontendUrl = _config["AppSettings:FrontendUrl"];
        var resetLink = $"{frontendUrl}/reset-password?token={token}&type=firm";

        try { await _email.SendPasswordResetEmailAsync(user.Email, user.FullName, resetLink); }
        catch { }

        return Ok(new { message = genericResponse });
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest req)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u =>
            u.PasswordResetToken == req.Token &&
            u.PasswordResetTokenExpiresAt > DateTime.UtcNow &&
            !u.IsDeleted);

        if (user == null)
            return BadRequest(new { message = "Reset link is invalid or has expired." });

        var (pwValid, pwMessage) = PasswordValidator.Validate(req.NewPassword, strict: true);
        if (!pwValid)
            return BadRequest(new { message = pwMessage });

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.NewPassword);
        user.PasswordResetToken = null;
        user.PasswordResetTokenExpiresAt = null;

        _db.AuditLogs.Add(new Models.AuditLog
        {
            TenantId = user.TenantId,
            UserId = user.UserId,
            Action = "PasswordReset",
            EntityType = "User",
            EntityId = user.UserId.ToString()
        });

        await _db.SaveChangesAsync();
        return Ok(new { message = "Password reset successfully. You can now log in." });
    }
    [HttpPost("change-password")]
    [Microsoft.AspNetCore.Authorization.Authorize]
    public async Task<IActionResult> ChangePassword(
    ChangePasswordRequest req,
    [FromServices] ITenantContext tenant)
    {
        var user = await _db.Users
            .FirstOrDefaultAsync(u => u.UserId == tenant.UserId && !u.IsDeleted);

        if (user == null) return NotFound();

        // Verify current password
        if (!BCrypt.Net.BCrypt.Verify(req.CurrentPassword, user.PasswordHash))
            return BadRequest(new { message = "Current password is incorrect." });

        // Validate new password
        var (pwValid, pwMessage) = PasswordValidator.Validate(req.NewPassword, strict: true);
        if (!pwValid)
            return BadRequest(new { message = pwMessage });

        // Make sure new password isn't the same as current
        if (BCrypt.Net.BCrypt.Verify(req.NewPassword, user.PasswordHash))
            return BadRequest(new { message = "New password must be different from your current password." });

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.NewPassword);
        user.UpdatedAt = DateTime.UtcNow;

        _db.AuditLogs.Add(new Models.AuditLog
        {
            TenantId = tenant.TenantId,
            UserId = tenant.UserId,
            Action = "PasswordChanged",
            EntityType = "User",
            EntityId = user.UserId.ToString()
        });

        await _db.SaveChangesAsync();
        return Ok(new { message = "Password changed successfully." });
    }
}