using LexCore.API.Data;
using LexCore.API.DTOs;
using LexCore.API.Helpers;
using LexCore.API.Models;
using LexCore.API.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LexCore.API.Controllers;

[ApiController]
[Route("api/client/auth")]
public class ClientAuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly JwtHelper _jwt;
    private readonly RecaptchaService _recaptcha;
    private readonly EmailService _email;
    private readonly IConfiguration _config;

    public ClientAuthController(AppDbContext db, JwtHelper jwt, RecaptchaService recaptcha, EmailService email, IConfiguration config)
    {
        _db = db;
        _jwt = jwt;
        _recaptcha = recaptcha;
        _email = email;
        _config = config;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(ClientRegisterRequest req)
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

        // Password validation — lighter for clients (no strict pattern check)
        var (pwValid, pwMessage) = PasswordValidator.Validate(req.Password, strict: false);
        if (!pwValid)
            return BadRequest(new { message = pwMessage });

        var exists = await _db.Clients.AnyAsync(c => c.Email == req.Email.ToLower().Trim());
        if (exists)
            return Conflict(new { message = "An account with this email already exists." });

        var client = new Client
        {
            FullName = req.FullName.Trim(),
            Email = req.Email.ToLower().Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password),
            Phone = req.Phone?.Trim()
        };

        _db.Clients.Add(client);
        await _db.SaveChangesAsync();

        var token = _jwt.GenerateClientToken(client);
        return Ok(new ClientAuthResponse(token, client.ClientId, client.FullName, client.Email));
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(ClientLoginRequest req)
    {
        // reCAPTCHA verification
        if (string.IsNullOrWhiteSpace(req.RecaptchaToken) ||
            !await _recaptcha.VerifyAsync(req.RecaptchaToken))
            return BadRequest(new { message = "reCAPTCHA verification failed. Please try again." });

        var client = await _db.Clients
            .FirstOrDefaultAsync(c =>
                c.Email == req.Email.ToLower().Trim() &&
                c.IsActive);

        if (client == null || !BCrypt.Net.BCrypt.Verify(req.Password, client.PasswordHash))
            return Unauthorized(new { message = "Invalid email or password." });

        var token = _jwt.GenerateClientToken(client);
        return Ok(new ClientAuthResponse(token, client.ClientId, client.FullName, client.Email));
    }
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ClientForgotPasswordRequest req)
    {
        const string genericResponse = "If an account exists with that email, a reset link has been sent.";

        var client = await _db.Clients.FirstOrDefaultAsync(c =>
            c.Email == req.Email.ToLower().Trim() && c.IsActive);

        if (client == null)
            return Ok(new { message = genericResponse });

        var token = Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(32));

        client.PasswordResetToken = token;
        client.PasswordResetTokenExpiresAt = DateTime.UtcNow.AddMinutes(30);
        await _db.SaveChangesAsync();

        var frontendUrl = _config["AppSettings:FrontendUrl"];
        var resetLink = $"{frontendUrl}/reset-password?token={token}&type=client";

        try
        {
            await _email.SendPasswordResetEmailAsync(client.Email, client.FullName, resetLink);
        }
        catch { }

        return Ok(new { message = genericResponse });
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest req)
    {
        var client = await _db.Clients.FirstOrDefaultAsync(c =>
            c.PasswordResetToken == req.Token &&
            c.PasswordResetTokenExpiresAt > DateTime.UtcNow);

        if (client == null)
            return BadRequest(new { message = "Reset link is invalid or has expired." });

        // Lighter validation for clients
        var (pwValid, pwMessage) = PasswordValidator.Validate(req.NewPassword, strict: false);
        if (!pwValid)
            return BadRequest(new { message = pwMessage });

        client.PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.NewPassword);
        client.PasswordResetToken = null;
        client.PasswordResetTokenExpiresAt = null;
        await _db.SaveChangesAsync();

        return Ok(new { message = "Password reset successfully. You can now log in." });
    }
}