using LexCore.API.Models;
using Microsoft.EntityFrameworkCore;

namespace LexCore.API.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<SuperAdmin> SuperAdmins => Set<SuperAdmin>();
    public DbSet<LawSpecialization> LawSpecializations => Set<LawSpecialization>();
    public DbSet<TenantSpecialization> TenantSpecializations => Set<TenantSpecialization>();
    public DbSet<User> Users => Set<User>();
    public DbSet<TwoFactorAuth> TwoFactorAuth => Set<TwoFactorAuth>();
    public DbSet<ContractTemplate> ContractTemplates => Set<ContractTemplate>();
    public DbSet<ContractClause> ContractClauses => Set<ContractClause>();
    public DbSet<Contract> Contracts => Set<Contract>();
    public DbSet<ContractVersion> ContractVersions => Set<ContractVersion>();
    public DbSet<Approval> Approvals => Set<Approval>();
    public DbSet<ApprovalHistory> ApprovalHistory => Set<ApprovalHistory>();
    public DbSet<ComplianceFlag> ComplianceFlags => Set<ComplianceFlag>();
    public DbSet<RenewalAlert> RenewalAlerts => Set<RenewalAlert>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<ClientInquiry> ClientInquiries => Set<ClientInquiry>();
    public DbSet<Client> Clients => Set<Client>();
    public DbSet<OtpCode> OtpCodes => Set<OtpCode>();
    public DbSet<SubscriptionPayment> SubscriptionPayments => Set<SubscriptionPayment>();
    public DbSet<CasePayment> CasePayments => Set<CasePayment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Explicit primary keys (non-convention names)
        modelBuilder.Entity<ClientInquiry>().HasKey(c => c.InquiryId);
        modelBuilder.Entity<AuditLog>().HasKey(a => a.LogId);
        modelBuilder.Entity<RenewalAlert>().HasKey(r => r.AlertId);
        modelBuilder.Entity<ComplianceFlag>().HasKey(c => c.FlagId);
        modelBuilder.Entity<ContractClause>().HasKey(c => c.ClauseId);
        modelBuilder.Entity<ApprovalHistory>().HasKey(a => a.HistoryId);
        modelBuilder.Entity<TwoFactorAuth>().HasKey(t => t.TwoFAId);
        modelBuilder.Entity<Client>().HasKey(c => c.ClientId);
        modelBuilder.Entity<CasePayment>().HasKey(c => c.PaymentId);
        modelBuilder.Entity<SubscriptionPayment>().HasKey(s => s.PaymentId);
        modelBuilder.Entity<OtpCode>().ToTable("OtpCodes");


        modelBuilder.Entity<TenantSpecialization>()
        .HasOne(ts => ts.Tenant)
        .WithMany(t => t.TenantSpecializations)
        .HasForeignKey(ts => ts.TenantId);

        modelBuilder.Entity<TenantSpecialization>()
        .HasOne(ts => ts.LawSpecialization)
        .WithMany(ls => ls.TenantSpecializations)
        .HasForeignKey(ts => ts.SpecializationId);

        // Unique constraints
        modelBuilder.Entity<Tenant>()
            .HasIndex(t => t.Slug).IsUnique();
        modelBuilder.Entity<Tenant>()
            .HasIndex(t => t.ContactEmail).IsUnique();
        modelBuilder.Entity<User>()
            .HasIndex(u => new { u.Email, u.TenantId }).IsUnique();
        modelBuilder.Entity<TenantSpecialization>()
            .HasIndex(ts => new { ts.TenantId, ts.SpecializationId }).IsUnique();
        modelBuilder.Entity<Client>()
            .HasIndex(c => c.Email).IsUnique();

        // Approval → two FKs to Users (no cascade)
        modelBuilder.Entity<Approval>()
            .HasOne(a => a.AssignedToUser)
            .WithMany()
            .HasForeignKey(a => a.AssignedToUserId)
            .OnDelete(DeleteBehavior.NoAction);

        modelBuilder.Entity<Approval>()
            .HasOne(a => a.RequestedByUser)
            .WithMany()
            .HasForeignKey(a => a.RequestedByUserId)
            .OnDelete(DeleteBehavior.NoAction);

        // Contract → template (no cascade)
        modelBuilder.Entity<Contract>()
            .HasOne(c => c.Template)
            .WithMany(t => t.Contracts)
            .HasForeignKey(c => c.TemplateId)
            .OnDelete(DeleteBehavior.NoAction);

        // ContractVersion → User (no cascade)
        modelBuilder.Entity<ContractVersion>()
            .HasOne(v => v.EditedByUser)
            .WithMany()
            .HasForeignKey(v => v.EditedByUserId)
            .OnDelete(DeleteBehavior.NoAction);

        // ApprovalHistory → User (no cascade)
        modelBuilder.Entity<ApprovalHistory>()
            .HasOne(h => h.ActedByUser)
            .WithMany()
            .HasForeignKey(h => h.ActedByUserId)
            .OnDelete(DeleteBehavior.NoAction);

        // ContractTemplate → User (no cascade)
        modelBuilder.Entity<ContractTemplate>()
            .HasOne(t => t.CreatedByUser)
            .WithMany()
            .HasForeignKey(t => t.CreatedByUserId)
            .OnDelete(DeleteBehavior.NoAction);

        modelBuilder.Entity<SubscriptionPayment>().ToTable("SubscriptionPayments");
        modelBuilder.Entity<CasePayment>().ToTable("CasePayments");
        modelBuilder.Entity<CasePayment>()
            .HasOne(c => c.Client)
            .WithMany()
            .HasForeignKey(c => c.ClientId)
            .OnDelete(DeleteBehavior.NoAction);
        modelBuilder.Entity<CasePayment>()
            .HasOne(c => c.Tenant)
            .WithMany()
            .HasForeignKey(c => c.TenantId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}