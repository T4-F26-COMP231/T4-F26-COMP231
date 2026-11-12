namespace MyCombo.Api.Models;

/// <summary>One style a user chose on the Account screen (US07). A user can choose several.</summary>
public class UserPreferredStyle
{
    public int UserId { get; set; }
    public User? User { get; set; }

    public ItemStyle Style { get; set; }
}
