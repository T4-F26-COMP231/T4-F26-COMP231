namespace MyCombo.Api.Models;

public class User
{
    public int Id { get; set; }

    public required string DisplayName { get; set; }

    public required string Email { get; set; }

    // New accounts are Regular Users; staff roles are granted by a User Admin (US82).
    public UserRole Role { get; set; } = UserRole.User;
}
