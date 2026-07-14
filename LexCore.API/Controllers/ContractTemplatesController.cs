using LexCore.API.Data;
using LexCore.API.DTOs;
using LexCore.API.Interfaces;
using LexCore.API.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LexCore.API.Controllers;

public class ContractTemplatesController : BaseController
{
    private readonly AppDbContext _db;

    public ContractTemplatesController(ITenantContext tenant, AppDbContext db)
        : base(tenant)
    {
        _db = db;
    }

    // GET all templates for this tenant
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var templates = await _db.ContractTemplates
            .Where(t => t.TenantId == Tenant.TenantId && !t.IsDeleted)
            .OrderByDescending(t => t.CreatedAt)
            .Select(t => new
            {
                t.TemplateId,
                t.Title,
                t.ContractType,
                t.IsActive,
                t.CreatedAt,
                ClauseCount = t.Clauses.Count,
                CreatedByName = t.CreatedByUser.FullName
            })
            .ToListAsync();

        return Ok(templates);
    }

    // GET single template with clauses
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var template = await _db.ContractTemplates
            .Where(t => t.TemplateId == id
                     && t.TenantId == Tenant.TenantId
                     && !t.IsDeleted)
            .Select(t => new
            {
                t.TemplateId,
                t.Title,
                t.ContractType,
                t.DefaultContent,
                t.IsActive,
                t.CreatedAt,
                t.UpdatedAt,
                CreatedByName = t.CreatedByUser.FullName,
                Clauses = t.Clauses
                    .OrderBy(c => c.SortOrder)
                    .Select(c => new
                    {
                        c.ClauseId,
                        c.ClauseTitle,
                        c.ClauseBody,
                        c.SortOrder,
                        c.IsOptional
                    }).ToList()
            })
            .FirstOrDefaultAsync();

        if (template == null) return NotFound();
        return Ok(template);
    }

    // POST create template
    [HttpPost]
    public async Task<IActionResult> Create(CreateTemplateRequest req)
    {
        if (!IsAdmin && !IsLawyer) return ForbidRole("Admin or Lawyer");

        var template = new ContractTemplate
        {
            TenantId = Tenant.TenantId,
            CreatedByUserId = Tenant.UserId,
            Title = req.Title,
            ContractType = req.ContractType,
            DefaultContent = req.DefaultContent,
            IsActive = true
        };

        _db.ContractTemplates.Add(template);

        // Add clauses if provided
        if (req.Clauses != null)
        {
            for (int i = 0; i < req.Clauses.Count; i++)
            {
                var clause = req.Clauses[i];
                _db.ContractClauses.Add(new ContractClause
                {
                    TemplateId = template.TemplateId,
                    ClauseTitle = clause.ClauseTitle,
                    ClauseBody = clause.ClauseBody,
                    SortOrder = i,
                    IsOptional = clause.IsOptional
                });
            }
        }

        _db.AuditLogs.Add(new AuditLog
        {
            TenantId = Tenant.TenantId,
            UserId = Tenant.UserId,
            Action = "Created",
            EntityType = "ContractTemplate",
            EntityId = template.TemplateId.ToString(),
            NewValue = template.Title
        });

        await _db.SaveChangesAsync();
        return Ok(new { template.TemplateId, template.Title, template.ContractType });
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, CreateTemplateRequest req)
    {
        if (!IsAdmin && !IsLawyer) return ForbidRole("Admin or Lawyer");

        var template = await _db.ContractTemplates
            .Include(t => t.Clauses)
            .FirstOrDefaultAsync(t => t.TemplateId == id
                                   && t.TenantId == Tenant.TenantId
                                   && !t.IsDeleted);

        if (template == null) return NotFound();

        template.Title = req.Title;
        template.ContractType = req.ContractType;
        template.DefaultContent = req.DefaultContent;
        template.UpdatedAt = DateTime.UtcNow;

        // Replace all clauses
        _db.ContractClauses.RemoveRange(template.Clauses);

        if (req.Clauses != null)
        {
            for (int i = 0; i < req.Clauses.Count; i++)
            {
                var clause = req.Clauses[i];
                _db.ContractClauses.Add(new ContractClause
                {
                    TemplateId = template.TemplateId,
                    ClauseTitle = clause.ClauseTitle,
                    ClauseBody = clause.ClauseBody,
                    SortOrder = i,
                    IsOptional = clause.IsOptional
                });
            }
        }

        _db.AuditLogs.Add(new AuditLog
        {
            TenantId = Tenant.TenantId,
            UserId = Tenant.UserId,
            Action = "Updated",
            EntityType = "ContractTemplate",
            EntityId = template.TemplateId.ToString(),
            NewValue = template.Title
        });

        await _db.SaveChangesAsync();
        return Ok(new { template.TemplateId, template.Title });
    }

    // DELETE soft delete
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        if (!IsAdmin) return ForbidRole("Admin");

        var template = await _db.ContractTemplates
            .FirstOrDefaultAsync(t => t.TemplateId == id
                                   && t.TenantId == Tenant.TenantId
                                   && !t.IsDeleted);

        if (template == null) return NotFound();

        template.IsDeleted = true;
        template.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return NoContent();
    }
}