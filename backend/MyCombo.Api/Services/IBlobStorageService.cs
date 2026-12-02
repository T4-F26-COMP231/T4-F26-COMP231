namespace MyCombo.Api.Services;

/// <summary>
/// Service for uploading and deleting item photos in Azure Blob Storage (US10, US11, US18).
/// </summary>
public interface IBlobStorageService
{
    Task<string> UploadAsync(Stream content, string fileName, string contentType, CancellationToken cancellationToken = default);
    Task<(byte[] Content, string ContentType)?> GetLocalAsync(string blobName, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(string? photoUrl, CancellationToken cancellationToken = default);
}
