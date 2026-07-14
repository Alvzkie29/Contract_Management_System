using Resend;

namespace LexCore.API.Services;

public class EmailService
{
    private readonly IResend _resend;
    private readonly IConfiguration _config;

    public EmailService(IResend resend, IConfiguration config)
    {
        _resend = resend;
        _config = config;
    }

    private string FromAddress =>
        $"{_config["ResendSettings:FromName"]} <{_config["ResendSettings:FromEmail"]}>";

    // ── CONTRACT SUBMITTED ───────────────────────────────────
    public async Task SendContractSubmittedAsync(
        string toEmail, string toName,
        string contractTitle, string submittedByName)
    {
        var message = new EmailMessage
        {
            From = FromAddress,
            To = { toEmail },
            Subject = $"Contract Submitted for Review: {contractTitle}",
            HtmlBody = $"""
                <h2>Contract Submitted for Review</h2>
                <p>Hello {toName},</p>
                <p>The contract <strong>{contractTitle}</strong> has been submitted
                for approval by <strong>{submittedByName}</strong>.</p>
                <p>Please log in to LexCore to review and assign it to a lawyer.</p>
                <br/>
                <p>LexCore Team</p>
                """
        };

        await _resend.EmailSendAsync(message);
    }

    // ── CONTRACT APPROVED ────────────────────────────────────
    public async Task SendContractApprovedAsync(
        string toEmail, string toName,
        string contractTitle, string approvedByName)
    {
        var message = new EmailMessage
        {
            From = FromAddress,
            To = { toEmail },
            Subject = $"Contract Approved: {contractTitle}",
            HtmlBody = $"""
                <h2>Contract Approved</h2>
                <p>Hello {toName},</p>
                <p>Great news! The contract <strong>{contractTitle}</strong> has been
                <strong style="color:green">approved</strong> by
                <strong>{approvedByName}</strong>.</p>
                <p>Log in to LexCore to view the approved contract.</p>
                <br/>
                <p>LexCore Team</p>
                """
        };

        await _resend.EmailSendAsync(message);
    }

    // ── CONTRACT REJECTED ────────────────────────────────────
    public async Task SendContractRejectedAsync(
        string toEmail, string toName,
        string contractTitle, string rejectedByName, string? comments)
    {
        var message = new EmailMessage
        {
            From = FromAddress,
            To = { toEmail },
            Subject = $"Contract Rejected: {contractTitle}",
            HtmlBody = $"""
                <h2>Contract Rejected</h2>
                <p>Hello {toName},</p>
                <p>The contract <strong>{contractTitle}</strong> has been
                <strong style="color:red">rejected</strong> by
                <strong>{rejectedByName}</strong>.</p>
                {(comments != null ? $"<p><strong>Comments:</strong> {comments}</p>" : "")}
                <p>Please log in to LexCore to revise and resubmit the contract.</p>
                <br/>
                <p>LexCore Team</p>
                """
        };

        await _resend.EmailSendAsync(message);
    }

    // ── CONTRACT EXPIRY ALERT ────────────────────────────────
    public async Task SendExpiryAlertAsync(
        string toEmail, string toName,
        string contractTitle, DateOnly expiryDate, int daysLeft)
    {
        var message = new EmailMessage
        {
            From = FromAddress,
            To = { toEmail },
            Subject = $"Contract Expiring in {daysLeft} Days: {contractTitle}",
            HtmlBody = $"""
                <h2>Contract Expiry Alert</h2>
                <p>Hello {toName},</p>
                <p>The contract <strong>{contractTitle}</strong> is expiring in
                <strong style="color:orange">{daysLeft} days</strong>
                on <strong>{expiryDate:MMMM dd, yyyy}</strong>.</p>
                <p>Please log in to LexCore to review and take action on this contract.</p>
                <br/>
                <p>LexCore Team</p>
                """
        };

        await _resend.EmailSendAsync(message);
    }

    // ── CLIENT INQUIRY RECEIVED ──────────────────────────────
    public async Task SendInquiryReceivedToFirmAsync(
        string toEmail, string toName,
        string clientName, string subject, string firmName)
    {
        var message = new EmailMessage
        {
            From = FromAddress,
            To = { toEmail },
            Subject = $"New Client Inquiry: {subject}",
            HtmlBody = $"""
                <h2>New Client Inquiry Received</h2>
                <p>Hello {toName},</p>
                <p>A new inquiry has been submitted to <strong>{firmName}</strong>
                by <strong>{clientName}</strong>.</p>
                <p><strong>Subject:</strong> {subject}</p>
                <p>Please log in to LexCore to review and assign this inquiry
                to a lawyer.</p>
                <br/>
                <p>LexCore Team</p>
                """
        };

        await _resend.EmailSendAsync(message);
    }

    // ── INQUIRY CONFIRMATION TO CLIENT ───────────────────────
    public async Task SendInquiryConfirmationToClientAsync(
        string toEmail, string clientName,
        string subject, string firmName)
    {
        var message = new EmailMessage
        {
            From = FromAddress,
            To = { toEmail },
            Subject = $"Your Inquiry Has Been Received — {firmName}",
            HtmlBody = $"""
                <h2>Inquiry Received</h2>
                <p>Hello {clientName},</p>
                <p>Thank you for reaching out to <strong>{firmName}</strong>.</p>
                <p>Your inquiry regarding <strong>{subject}</strong> has been
                received and is being reviewed. A lawyer will be assigned to
                your case shortly.</p>
                <p>You can track your inquiry status by logging in to LexCore.</p>
                <br/>
                <p>LexCore Team</p>
                """
        };

        await _resend.EmailSendAsync(message);
    }

    public async Task SendOtpEmailAsync(string toEmail, string toName, string code)
    {
        var message = new EmailMessage
        {
            From = FromAddress,
            To = { toEmail },
            Subject = "Your LexCore Login Verification Code",
            HtmlBody = $"""
            <h2>Login Verification Code</h2>
            <p>Hello {toName},</p>
            <p>Your one-time verification code is:</p>
            <div style="font-size:36px;font-weight:bold;letter-spacing:8px;
                        color:#B8860B;margin:20px 0;text-align:center">
                {code}
            </div>
            <p>This code expires in <strong>10 minutes</strong>.</p>
            <p>If you did not attempt to log in, please ignore this email.</p>
            <br/>
            <p>LexCore Team</p>
            """
        };
        await _resend.EmailSendAsync(message);
    }
    public async Task SendPasswordResetEmailAsync(
    string toEmail, string toName, string resetLink)
    {
        var message = new EmailMessage
        {
            From = FromAddress,
            To = { toEmail },
            Subject = "Reset Your LexCore Password",
            HtmlBody = $"""
            <div style="font-family:sans-serif;max-width:480px;margin:auto">
                <h2 style="color:#1a1a2e">Password Reset Request</h2>
                <p>Hello {toName},</p>
                <p>We received a request to reset your LexCore password.
                Click the button below to set a new password:</p>
                <div style="text-align:center;margin:32px 0">
                    <a href="{resetLink}"
                       style="background:#D4A017;color:white;padding:14px 32px;
                              border-radius:8px;text-decoration:none;
                              font-weight:bold;font-size:15px">
                        Reset Password
                    </a>
                </div>
                <p style="color:#666;font-size:13px">
                    This link expires in <strong>30 minutes</strong>.
                    If you did not request a password reset, you can safely
                    ignore this email.
                </p>
                <br/>
                <p>LexCore Team</p>
            </div>
            """
        };
        await _resend.EmailSendAsync(message);
    }
}