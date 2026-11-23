using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;

namespace MyCombo.Api.Services;

/// <summary>
/// Uploads photos to Azure Blob Storage (US10, US11).
/// In Azure, uses the configured Blob Storage connection string.
/// In local development and tests without an Azure connection string,
/// simulates Blob Storage by generating a unique blob URL.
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
}
