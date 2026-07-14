using LexCore.API.Data;
using LexCore.API.Models;
using Microsoft.EntityFrameworkCore;

namespace LexCore.API.Services;

public class RenewalAlertService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<RenewalAlertService> _logger;

    public RenewalAlertService(
        IServiceScopeFactory scopeFactory,
        ILogger<RenewalAlertService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await CheckAndSendAlertsAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in RenewalAlertService");
            }

            // Run once per day — in production you'd align this to midnight
            await Task.Delay(TimeSpan.FromHours(24), stoppingToken);
        }
    }

    private async Task CheckAndSendAlertsAsync()
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var email = scope.ServiceProvider.GetRequiredService<EmailService>();

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var thresholds = new[] { 30, 15, 7 };

        // ── STEP 1: Mark expired contracts ─────
        var expiredContracts = await db.Contracts
            .Where(c => c.ExpiryDate < today
                     && !c.IsDeleted
                     && c.Status == "Approved") 
            .ToListAsync();

        foreach (var contract in expiredContracts)
        {
            contract.Status = "Expired";
            contract.UpdatedAt = DateTime.UtcNow;

            db.AuditLogs.Add(new AuditLog
            {
                TenantId = contract.TenantId,
                Action = "Expired",
                EntityType = "Contract",
                EntityId = contract.ContractId.ToString(),
                OldValue = "Approved",
                NewValue = "Expired"
            });

            _logger.LogInformation(
                "Contract {Title} marked as Expired", contract.Title);
        }

        if (expiredContracts.Any())
            await db.SaveChangesAsync();

        // ── STEP 2: Send renewal alerts ───
        foreach (var days in thresholds)
        {
            var targetDate = today.AddDays(days);

            var contracts = await db.Contracts
                .Include(c => c.CreatedByUser)
                .Where(c => c.ExpiryDate == targetDate
                         && !c.IsDeleted
                         && c.Status == "Approved"
                         && !db.RenewalAlerts.Any(a =>
                             a.ContractId == c.ContractId &&
                             a.DaysBeforeExpiry == days &&
                             a.EmailSent))
                .ToListAsync();

            foreach (var contract in contracts)
            {
                try
                {
                    await email.SendExpiryAlertAsync(
                        contract.CreatedByUser.Email,
                        contract.CreatedByUser.FullName,
                        contract.Title,
                        contract.ExpiryDate!.Value,
                        days);

                    db.RenewalAlerts.Add(new RenewalAlert
                    {
                        ContractId = contract.ContractId,
                        DaysBeforeExpiry = days,
                        EmailSent = true,
                        SentAt = DateTime.UtcNow,
                        ScheduledAt = DateTime.UtcNow
                    });

                    _logger.LogInformation(
                        "Renewal alert sent for {Title} ({Days} days)",
                        contract.Title, days);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex,
                        "Failed to send renewal alert for {Id}",
                        contract.ContractId);
                }
            }

            await db.SaveChangesAsync();
        }
    }
}