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
[Route("api/casepayments")]
[Authorize]
public class CasePaymentController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly PayMongoService _paymongo;
    private readonly IClientContext _client;

    public CasePaymentController(
        AppDbContext db,
        PayMongoService paymongo,
        IClientContext client)
    {
        _db = db;
        _paymongo = paymongo;
        _client = client;
    }

    // POST — Admin requests payment from client after lawyer assigned
    [HttpPost("request")]
    public async Task<IActionResult> RequestPayment([FromBody] RequestCasePaymentDto req)
    {
        var inquiry = await _db.ClientInquiries
            .Include(i => i.Tenant)
            .FirstOrDefaultAsync(i => i.InquiryId == req.InquiryId);

        if (inquiry == null) return NotFound();
        if (inquiry.AssignedLawyerId == null)
            return BadRequest(new { message = "A lawyer must be assigned before requesting payment." });

        // Check no pending payment already exists
        var existing = await _db.CasePayments
            .AnyAsync(p => p.InquiryId == req.InquiryId && p.Status != "Failed");
        if (existing)
            return BadRequest(new { message = "A payment has already been requested for this inquiry." });

        var (linkId, checkoutUrl) = await _paymongo.CreatePaymentLinkAsync(
            description: $"Legal consultation — {inquiry.Tenant.Name}",
            amountInCentavos: req.AmountInCentavos,
            referenceNumber: $"CASE-{inquiry.InquiryId}"
        );

        var payment = new CasePayment
        {
            InquiryId = req.InquiryId,
            ClientId = inquiry.ClientId!.Value,
            TenantId = inquiry.TenantId,
            Amount = req.AmountInCentavos,
            Status = "Pending",
            PaymentLinkId = linkId,
            PaymentLinkUrl = checkoutUrl
        };

        _db.CasePayments.Add(payment);
        await _db.SaveChangesAsync();

        return Ok(new
        {
            payment.PaymentId,
            AmountInPesos = req.AmountInCentavos / 100.0,
            CheckoutUrl = checkoutUrl,
            message = "Payment link created and sent to client."
        });
    }

    // GET — Client sees their pending case payments
    [HttpGet("my-payments")]
    public async Task<IActionResult> GetMyPayments()
    {
        if (!_client.IsAuthenticated)
            return Unauthorized();

        var payments = await _db.CasePayments
            .Where(p => p.ClientId == _client.ClientId)
            .OrderByDescending(p => p.CreatedAt)
            .Select(p => new
            {
                p.PaymentId,
                p.Status,
                AmountInPesos = p.Amount / 100.0,
                p.PaymentLinkUrl,
                p.PaidAt,
                p.CreatedAt,
                FirmName = p.Tenant.Name,
                InquirySubject = p.Inquiry.Subject
            })
            .ToListAsync();

        return Ok(payments);
    }

    // POST — Client verifies their case payment
    [HttpPost("verify/{paymentId:guid}")]
    public async Task<IActionResult> VerifyPayment(Guid paymentId)
    {
        if (!_client.IsAuthenticated)
            return Unauthorized();

        var payment = await _db.CasePayments
            .FirstOrDefaultAsync(p => p.PaymentId == paymentId
                                   && p.ClientId == _client.ClientId);

        if (payment == null) return NotFound();
        if (payment.Status == "Paid")
            return BadRequest(new { message = "Already paid." });

        var isPaid = await _paymongo.IsLinkPaidAsync(payment.PaymentLinkId!);
        if (!isPaid)
            return BadRequest(new { message = "Payment not completed yet." });

        payment.Status = "Paid";
        payment.PaidAt = DateTime.UtcNow;

        // Update inquiry status to Responded
        var inquiry = await _db.ClientInquiries.FindAsync(payment.InquiryId);
        if (inquiry != null) inquiry.Status = "Responded";

        await _db.SaveChangesAsync();

        return Ok(new
        {
            message = "Payment confirmed. Your lawyer will be in touch shortly.",
            paidAt = payment.PaidAt,
            status = "Paid"
        });
    }
}