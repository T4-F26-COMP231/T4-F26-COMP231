namespace MyCombo.Api.Models;

/// <summary>One permission held by a staff account (US82). Revoking it deletes the row.</summary>
public class UserPermission
{
    public int UserId { get; set; }
    public User? User { get; set; }

    public Permission Permission { get; set; }
}
