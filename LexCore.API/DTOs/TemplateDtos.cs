namespace LexCore.API.DTOs;

public record ClauseRequest(
    string ClauseTitle,
    string ClauseBody,
    bool IsOptional
);

public record CreateTemplateRequest(
    string Title,
    string ContractType,
    string? DefaultContent,
    List<ClauseRequest>? Clauses
);