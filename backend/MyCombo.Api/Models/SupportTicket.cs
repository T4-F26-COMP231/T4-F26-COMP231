namespace MyCombo.Api.Models;

/// <summary>A problem reported by a user (US46, US49, US50, US83, US86, US87).</summary>
public class SupportTicket
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    public required string Description { get; set; }

    // Screen the bug was reported from, e.g. "Outfit Results" (US49).
    public string? ScreenName { get; set; }

    // Blob Storage URL of the attached error log (US50).
    public string? ErrorLogUrl { get; set; }

    public TicketStatus Status { get; set; } = TicketStatus.Open;

    // Written by Customer Support when closing (US87).
    public string? ResolutionNote { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ClosedAt { get; set; }
}

public enum TicketStatus { Open, Closed }
