namespace LexCore.API.DTOs;

public record CreateContractRequest(
    string Title,
    string ContractType,
    string PartyOneName,
    string? PartyOneEmail,
    string PartyTwoName,
    string? PartyTwoEmail,
    string? Content,
    DateOnly? StartDate,
    DateOnly? ExpiryDate,
    Guid? TemplateId,
    string? ChangeNote
);

public record UpdateContractRequest(
    string Title,
    string ContractType,
    string PartyOneName,
    string? PartyOneEmail,
    string PartyTwoName,
    string? PartyTwoEmail,
    string? Content,
    DateOnly? StartDate,
    DateOnly? ExpiryDate,
    string? ChangeNote
);

public record ContractResponse(
    Guid ContractId,
    Guid TenantId,
    string Title,
    string ContractType,
    string Status,
    string PartyOneName,
    string? PartyOneEmail,
    string PartyTwoName,
    string? PartyTwoEmail,
    string? Content,
    DateOnly? StartDate,
    DateOnly? ExpiryDate,
    DateOnly? SignedDate,
    int VersionCount,
    string CreatedByFullName,
    DateTime CreatedAt,
    DateTime UpdatedAt
);

public record ContractSummaryResponse(
    Guid ContractId,
    string Title,
    string ContractType,
    string Status,
    string PartyOneName,
    string PartyTwoName,
    DateOnly? ExpiryDate,
    int VersionCount,
    DateTime CreatedAt
);

public record ContractVersionResponse(
    Guid VersionId,
    int VersionNumber,
    string ContentSnapshot,
    string? ChangeNote,
    string EditedByFullName,
    DateTime CreatedAt
);
public record CreateFlagRequest(
    Guid ContractId,
    string FlagType,
    string Description
);
public record RenewContractRequest(
    DateOnly? NewStartDate,
    DateOnly? NewExpiryDate
);
public record SubmitContractRequest(Guid AssignedLawyerId);