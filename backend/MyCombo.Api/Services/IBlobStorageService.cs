namespace MyCombo.Api.Services;

/// <summary>
/// Service for uploading photos and files to Azure Blob Storage (US10, US11).
/// </summary>
public interface IBlobStorageService
{
    Task<string> UploadAsync(Stream content, string fileName, string contentType, CancellationToken cancellationToken = default);
}
