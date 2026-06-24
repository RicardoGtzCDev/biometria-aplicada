using System.ComponentModel.DataAnnotations;
using Application.Common;

namespace Application.DTOs.Auth;

/// <summary>
/// Request payload for user registration.
/// </summary>
public class RegisterDto
{
    [Required(ErrorMessage = "Email is required.")]
    [EmailAddress(ErrorMessage = "Email must be a valid email address.")]
    [MaxLength(ValidationConstants.EmailMaxLength)]
    public required string Email { get; set; }

    [Required(ErrorMessage = "Password is required.")]
    [RegularExpression(
        ValidationConstants.PasswordRegexPattern,
        ErrorMessage = ValidationConstants.PasswordPolicyDescription)]
    public required string Password { get; set; }
}
