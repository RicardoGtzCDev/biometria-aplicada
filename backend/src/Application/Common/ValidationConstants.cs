namespace Application.Common;

/// <summary>
/// Centralized constants for validation rules.
/// </summary>
public static class ValidationConstants
{
    // ─── Field lengths ─────────────────────────────────────────────────────────
    public const int TitleMaxLength = 200;
    public const int DescriptionMaxLength = 2000;
    public const int EmailMaxLength = 256;

    // ─── Priority bounds ───────────────────────────────────────────────────────
    public const int PriorityMin = 1;
    public const int PriorityMax = 5;
    public const int PriorityDefault = 3;

    // ─── Pagination bounds ─────────────────────────────────────────────────────
    public const int DefaultPageSize = 10;
    public const int MaxPageSize = 50;

    // ─── OWASP password policy ─────────────────────────────────────────────────
    /// <summary>
    /// Regex enforcing OWASP password requirements:
    /// - Minimum 8 characters
    /// - At least one uppercase letter
    /// - At least one lowercase letter
    /// - At least one digit
    /// - At least one special character
    /// </summary>
    public const string PasswordRegexPattern =
        @"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\da-zA-Z]).{8,}$";

    /// <summary>
    /// Human-readable description of the OWASP password policy.
    /// </summary>
    public const string PasswordPolicyDescription =
        "Password must be at least 8 characters and contain: " +
        "one uppercase letter, one lowercase letter, one digit, and one special character.";
}
