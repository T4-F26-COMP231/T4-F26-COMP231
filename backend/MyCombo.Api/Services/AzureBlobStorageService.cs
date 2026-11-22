using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;

namespace MyCombo.Api.Services;

/// <summary>
/// Manages item photos in Azure Blob Storage (US10, US11, US18).
/// In Azure, uses the configured Blob Storage connection string.
/// In local development and tests without an Azure connection string,
/// simulates Blob Storage gracefully.
/// </summary>
public class AzureBlobStorageService : IBlobStorageService
{
    private readonly BlobContainerClient? _containerClient;
    private readonly string _fallbackBaseUrl;

    public AzureBlobStorageService(IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("BlobStorage")
                               ?? configuration["AzureStorage:ConnectionString"]
                               ?? configuration["BlobStorage:ConnectionString"];
        var containerName = configuration["AzureStorage:ContainerName"] ?? "clothing-items";

        if (!string.IsNullOrWhiteSpace(connectionString))
        {
            var blobServiceClient = new BlobServiceClient(connectionString);
            _containerClient = blobServiceClient.GetBlobContainerClient(containerName);
        }

        _fallbackBaseUrl = configuration["BlobStorage:BaseUrl"] ?? "https://mycombostorage.blob.core.windows.net/clothing-items";
    }

    public async Task<string> UploadAsync(Stream content, string fileName, string contentType, CancellationToken cancellationToken = default)
    {
        var extension = Path.GetExtension(fileName);
        if (string.IsNullOrWhiteSpace(extension))
        {
            extension = ".jpg";
        }
        var blobName = $"{Guid.NewGuid():N}{extension.ToLowerInvariant()}";

        if (_containerClient != null)
        {
            await _containerClient.CreateIfNotExistsAsync(PublicAccessType.Blob, cancellationToken: cancellationToken);
            var blobClient = _containerClient.GetBlobClient(blobName);
            await blobClient.UploadAsync(content, new BlobHttpHeaders { ContentType = contentType }, cancellationToken: cancellationToken);
            return blobClient.Uri.ToString();
        }

        return $"{_fallbackBaseUrl.TrimEnd('/')}/{blobName}";
    }

    public async Task<bool> DeleteAsync(string? photoUrl, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(photoUrl))
        {
            return false;
        }

        if (_containerClient != null)
        {
            try
            {
                var blobName = Uri.TryCreate(photoUrl, UriKind.Absolute, out var uri)
                    ? Path.GetFileName(uri.LocalPath)
                    : Path.GetFileName(photoUrl);

                if (string.IsNullOrWhiteSpace(blobName))
                {
                    return false;
                }

                var blobClient = _containerClient.GetBlobClient(blobName);
                var response = await blobClient.DeleteIfExistsAsync(cancellationToken: cancellationToken);
                return response.Value;
            }
            catch
            {
                return false;
            }
        }

        return true;
    }
}
