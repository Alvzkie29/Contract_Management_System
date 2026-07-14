namespace LexCore.API.DTOs;

public record RegisterRequest(
    string FullName,
    string Email,
    string Password,
    string Role,
    Guid TenantId,
    string? RecaptchaToken  
);

public record LoginRequest(
    string Email,
    string Password,
    string FirmCode,
    string? RecaptchaToken  
);

public record AuthResponse(
    string Token,
    string FullName,
    string Email,
    string Role,
    Guid TenantId,
    bool Requires2FA
);
public record SuperAdminLoginRequest(
    string Email,
    string Password
);
public record Enable2FARequest(bool Enable);

public record Verify2FARequest(
    string Email,
    string FirmCode,
    string Code
);
public record ForgotPasswordRequest(
    string Email,
    string FirmCode
);

public record ResetPasswordRequest(
    string Token,
    string NewPassword
);

public record ClientForgotPasswordRequest(
    string Email
);
public record ChangePasswordRequest(
    string CurrentPassword,
    string NewPassword
);

public record CreateTenantRequest(
    string Name,
    string Slug,
    string ContactEmail,
    string? ContactPhone,
    string? Address,
    string? SubscriptionPlan,

    string AdminFullName,
    string AdminEmail,
    string AdminPassword
);

public record SuperAdminCreateUserRequest(
    Guid TenantId,
    string FullName,
    string Email,
    string Password,
    string Role
);

public record ToggleTenantRequest(bool IsActive);

public record SubscriptionPayRequest(Guid TenantId, string Plan);
public record VerifySubscriptionRequest(Guid PaymentId);
public record RequestCasePaymentDto(Guid InquiryId, int AmountInCentavos);