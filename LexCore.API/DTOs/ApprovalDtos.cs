namespace LexCore.API.DTOs;

public record CreateApprovalRequest(
    Guid ContractId,
    Guid AssignedToUserId,  // which lawyer/admin must approve
    string? Comments
);

public record DecideApprovalRequest(
    string Decision,   // "Approved" or "Rejected"
    string? Comments
);

public record ApprovalResponse(
    Guid ApprovalId,
    Guid ContractId,
    string ContractTitle,
    string AssignedToFullName,
    string RequestedByFullName,
    string Status,
    string? Comments,
    DateTime? DecidedAt,
    DateTime CreatedAt,
    List<ApprovalHistoryResponse> History
);

public record ApprovalHistoryResponse(
    string FromStatus,
    string ToStatus,
    string ActedByFullName,
    string? Remarks,
    DateTime ChangedAt
);
public record LawyerDecideRequest(
    string Decision,   
    string? Comments
);

public record StaffContractStatusResponse(
    Guid ContractId,
    string ContractTitle,
    string ContractType,
    string ContractStatus,
    List<string> Reviewers,
    string? LatestFeedback,
    List<ApprovalHistoryResponse> Timeline,
    DateTime CreatedAt,
    DateTime UpdatedAt
);