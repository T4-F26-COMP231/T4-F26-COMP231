using System.Collections.Concurrent;
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;

namespace MyCombo.Api.Services;

/// <summary>
/// Manages item photos in Azure Blob Storage (US10, US11, US18).
/// In Azure, uses the configured Blob Storage connection string.
/// In local development and tests without an Azure connection string,
/// stores uploaded photos locally and serves them through the API.
/// </summary>
public class AzureBlobStorageService : IBlobStorageService
{
    private readonly BlobContainerClient? _containerClient;
    private readonly ConcurrentDictionary<string, (byte[] Content, string ContentType)> _localStore = new();
    private readonly string _localUploadDir;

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

        _localUploadDir = Path.Combine(Path.GetTempPath(), "mycombo-clothing-items");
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
            await blobClient.UploadAsync(
                content,
                new BlobUploadOptions { HttpHeaders = new BlobHttpHeaders { ContentType = contentType } },
                cancellationToken);
            return blobClient.Uri.ToString();
        }

        using var ms = new MemoryStream();
        await content.CopyToAsync(ms, cancellationToken);
        var bytes = ms.ToArray();
        _localStore[blobName] = (bytes, contentType);

        try
        {
            Directory.CreateDirectory(_localUploadDir);
            await File.WriteAllBytesAsync(Path.Combine(_localUploadDir, blobName), bytes, cancellationToken);
        }
        catch
        {
            // Keep in-memory copy if temp directory is unavailable
        }

        return $"/api/wardrobe/photo/clothing-items/{blobName}";
    }

    public async Task<(byte[] Content, string ContentType)?> GetLocalAsync(string blobName, CancellationToken cancellationToken = default)
    {
        var safeName = Path.GetFileName(blobName);
        if (string.IsNullOrWhiteSpace(safeName))
        {
            return null;
        }

        if (_localStore.TryGetValue(safeName, out var entry))
        {
            return entry;
        }

        var filePath = Path.Combine(_localUploadDir, safeName);
        if (!File.Exists(filePath))
        {
            return null;
        }

        var bytes = await File.ReadAllBytesAsync(filePath, cancellationToken);
        var contentType = Path.GetExtension(safeName).ToLowerInvariant() switch
        {
            ".png" => "image/png",
            ".webp" => "image/webp",
            ".heic" => "image/heic",
            _ => "image/jpeg",
        };
        _localStore[safeName] = (bytes, contentType);
        return (bytes, contentType);
    }

    public async Task<bool> DeleteAsync(string? photoUrl, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(photoUrl))
        {
            return false;
        }

        var blobName = Uri.TryCreate(photoUrl, UriKind.Absolute, out var uri)
            ? Path.GetFileName(uri.LocalPath)
            : Path.GetFileName(photoUrl);

        if (_containerClient != null)
        {
            try
            {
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

        if (!string.IsNullOrWhiteSpace(blobName))
        {
            _localStore.TryRemove(blobName, out _);
            try
            {
                var filePath = Path.Combine(_localUploadDir, blobName);
                if (File.Exists(filePath))
                {
                    File.Delete(filePath);
                }
            }
            catch
            {
                // Ignore local cleanup errors
            }
        }

        return true;
    }
}
