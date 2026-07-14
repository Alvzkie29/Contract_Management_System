namespace LexCore.API.DTOs;

public record ClientRegisterRequest(
    string FullName,
    string Email,
    string Password,
    string? Phone,
    string? RecaptchaToken   
);

public record ClientLoginRequest(
    string Email,
    string Password,
    string? RecaptchaToken   
);

public record ClientAuthResponse(
    string Token,
    Guid ClientId,
    string FullName,
    string Email
);

public record ClientProfileResponse(
    Guid ClientId,
    string FullName,
    string Email,
    string? Phone,
    DateTime CreatedAt
);
public record SubmitInquiryRequest(
    string Subject,
    string Message
);
public record AssignInquiryRequest(
    Guid LawyerId,
    string? AdminNotes
);
