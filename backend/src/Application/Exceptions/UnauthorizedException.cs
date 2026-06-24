namespace Application.Exceptions;

/// <summary>
/// Thrown when authentication fails (wrong password, etc.).
/// </summary>
public class UnauthorizedException : Exception
{
    public UnauthorizedException(string message) : base(message) { }
}
