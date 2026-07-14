using LexCore.API.Data;
using LexCore.API.DTOs;
using LexCore.API.Interfaces;
using LexCore.API.Models;
using LexCore.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace LexCore.API.Controllers;

[ApiController]
[Route("api/subscription")]
public class SubscriptionController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly PayMongoService _paymongo;

    private static readonly Dictionary<string, int> Plans = new()
    {
        { "Basic",      99900  },
        { "Pro",        249900 },
        { "Enterprise", 499900 }
    };

    public SubscriptionController(AppDbContext db, PayMongoService paymongo)
    {
        _db = db;
        _paymongo = paymongo;
    }

    // GET current subscription status
    [HttpGet("status/{tenantId:guid}")]
    public async Task<IActionResult> GetStatus(Guid tenantId)
    {
        var tenant = await _db.Tenants
            .Where(t => t.TenantId == tenantId)
            .Select(t => new
            {
                t.TenantId,
                t.Name,
                t.SubscriptionPlan,
                t.SubscriptionStatus,
                t.SubscriptionValidUntil
            })
            .FirstOrDefaultAsync();

        if (tenant == null) return NotFound();
        return Ok(tenant);
    }

    // POST create subscription payment link
    [HttpPost("pay")]
    public async Task<IActionResult> CreatePayment([FromBody] SubscriptionPayRequest req)
    {
        var tenant = await _db.Tenants.FindAsync(req.TenantId);
        if (tenant == null) return NotFound();

        if (!Plans.TryGetValue(req.Plan, out var amount))
            return BadRequest(new { message = "Invalid plan." });

        var (linkId, checkoutUrl) = await _paymongo.CreatePaymentLinkAsync(
            description: $"LexCore {req.Plan} Plan — {tenant.Name}",
            amountInCentavos: amount,
            referenceNumber: $"SUB-{tenant.TenantId}-{DateTime.UtcNow:yyyyMMdd}"
        );

        var payment = new SubscriptionPayment
        {
            TenantId = req.TenantId,
            SubscriptionPlan = req.Plan,
            Amount = amount,
            Status = "Pending",
            PaymentLinkId = linkId,
            PaymentLinkUrl = checkoutUrl
        };

        _db.SubscriptionPayments.Add(payment);
        await _db.SaveChangesAsync();

        return Ok(new
        {
            payment.PaymentId,
            payment.SubscriptionPlan,
            AmountInPesos = amount / 100.0,
            CheckoutUrl = checkoutUrl,
            LinkId = linkId
        });
    }

    // POST verify and activate subscription
    [HttpPost("verify")]
    public async Task<IActionResult> VerifyPayment([FromBody] VerifySubscriptionRequest req)
    {
        var payment = await _db.SubscriptionPayments
            .Include(p => p.Tenant)
            .FirstOrDefaultAsync(p => p.PaymentId == req.PaymentId);

        if (payment == null) return NotFound();
        if (payment.Status == "Paid")
            return BadRequest(new { message = "This payment has already been processed." });

        var isPaid = await _paymongo.IsLinkPaidAsync(payment.PaymentLinkId!);
        if (!isPaid)
            return BadRequest(new { message = "Payment not completed yet. Please finish the payment first." });

        // Activate subscription
        payment.Status = "Paid";
        payment.PaidAt = DateTime.UtcNow;
        payment.ValidUntil = DateTime.UtcNow.AddMonths(1);

        var tenant = payment.Tenant;
        tenant.SubscriptionPlan = payment.SubscriptionPlan;
        tenant.SubscriptionStatus = "Active";
        tenant.SubscriptionValidUntil = payment.ValidUntil;
        tenant.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return Ok(new
        {
            message = $"Subscription activated! Your {payment.SubscriptionPlan} plan is valid until {payment.ValidUntil:MMMM dd, yyyy}.",
            plan = payment.SubscriptionPlan,
            validUntil = payment.ValidUntil,
            status = "Active"
        });
    }

    // GET payment history for a tenant
    [HttpGet("history/{tenantId:guid}")]
    public async Task<IActionResult> GetHistory(Guid tenantId)
    {
        var payments = await _db.SubscriptionPayments
            .Where(p => p.TenantId == tenantId)
            .OrderByDescending(p => p.CreatedAt)
            .Select(p => new
            {
                p.PaymentId,
                p.SubscriptionPlan,
                AmountInPesos = p.Amount / 100.0,
                p.Status,
                p.PaidAt,
                p.ValidUntil,
                p.CreatedAt
            })
            .ToListAsync();

        return Ok(payments);
    }
    [HttpPost("webhook")]
    [AllowAnonymous] // PayMongo calls this, no JWT
    public async Task<IActionResult> Webhook()
    {
        using var reader = new StreamReader(Request.Body);
        var body = await reader.ReadToEndAsync();

        try
        {
            using var doc = JsonDocument.Parse(body);
            var root = doc.RootElement;
            var eventType = root.GetProperty("data")
                                 .GetProperty("attributes")
                                 .GetProperty("type")
                                 .GetString();

            if (eventType == "link.payment.paid")
            {
                var attributes = root.GetProperty("data")
                                     .GetProperty("attributes")
                                     .GetProperty("data")
                                     .GetProperty("attributes");

                var remarks = attributes.GetProperty("remarks").GetString();
                var linkId = root.GetProperty("data")
                                     .GetProperty("attributes")
                                     .GetProperty("data")
                                     .GetProperty("id")
                                     .GetString();

                // Handle subscription payment
                if (remarks != null && remarks.StartsWith("SUB-"))
                {
                    var payment = await _db.SubscriptionPayments
                        .Include(p => p.Tenant)
                        .FirstOrDefaultAsync(p => p.PaymentLinkId == linkId
                                               && p.Status == "Pending");

                    if (payment != null)
                    {
                        payment.Status = "Paid";
                        payment.PaidAt = DateTime.UtcNow;
                        payment.ValidUntil = DateTime.UtcNow.AddMonths(1);

                        payment.Tenant.SubscriptionPlan = payment.SubscriptionPlan;
                        payment.Tenant.SubscriptionStatus = "Active";
                        payment.Tenant.SubscriptionValidUntil = payment.ValidUntil;
                        payment.Tenant.UpdatedAt = DateTime.UtcNow;

                        await _db.SaveChangesAsync();
                    }
                }

                // Handle case payment
                if (remarks != null && remarks.StartsWith("CASE-"))
                {
                    var casePayment = await _db.CasePayments
                        .FirstOrDefaultAsync(p => p.PaymentLinkId == linkId
                                               && p.Status == "Pending");

                    if (casePayment != null)
                    {
                        casePayment.Status = "Paid";
                        casePayment.PaidAt = DateTime.UtcNow;

                        var inquiry = await _db.ClientInquiries
                            .FindAsync(casePayment.InquiryId);
                        if (inquiry != null)
                            inquiry.Status = "Responded";

                        await _db.SaveChangesAsync();
                    }
                }
            }

            return Ok();
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}