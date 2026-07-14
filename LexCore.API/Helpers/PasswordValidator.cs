namespace LexCore.API.Helpers;

public static class PasswordValidator
{
    public static (bool IsValid, string Message) Validate(string password, bool strict = true)
    {
        if (string.IsNullOrWhiteSpace(password))
            return (false, "Password is required.");

        if (password.Length < 10)
            return (false, "Password must be at least 10 characters.");

        if (!password.Any(char.IsUpper))
            return (false, "Password must contain at least one uppercase letter.");

        if (!password.Any(char.IsDigit))
            return (false, "Password must contain at least one number.");

        if (!password.Any(c => !char.IsLetterOrDigit(c)))
            return (false, "Password must contain at least one special character.");

        // Strict mode for firm users — block common weak patterns
        if (strict)
        {
            var lower = password.ToLower();
            string[] commonPatterns = ["password", "123456", "qwerty", "letmein", "welcome", "lexcore"];
            if (commonPatterns.Any(p => lower.Contains(p)))
                return (false, "Password is too common or easy to guess.");
        }

        return (true, string.Empty);
    }
}