namespace Application.Exceptions;

/// <summary>
/// Thrown when an operation conflicts with existing state
/// (e.g. duplicate email on registration).
/// </summary>
public class ConflictException : Exception
{
    public ConflictException(string message) : base(message) { }
}
