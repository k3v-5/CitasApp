using API.Helpers;
using API.Interfaces;
using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.Extensions.Options;

namespace API.Services;

public class PhotoService : IPhotoService
{
    private readonly Cloudinary _cloudinary;
    private readonly bool _configured;

    public PhotoService(IOptions<CloudinarySettings> config)
    {
        var settings = config.Value;
        _configured = !string.IsNullOrWhiteSpace(settings.CloudName)
            && !string.IsNullOrWhiteSpace(settings.ApiKey)
            && !string.IsNullOrWhiteSpace(settings.ApiSecret);

        if (_configured)
        {
            var acc = new Account(settings.CloudName, settings.ApiKey, settings.ApiSecret);
            _cloudinary = new Cloudinary(acc);
        }
    }

    public async Task<ImageUploadResult> AddPhotoAsync(IFormFile file)
    {
        var uploadResult = new ImageUploadResult();
        if (!_configured)
        {
            uploadResult.Error = new Error { Message = "Cloudinary no está configurado en el servidor." };
            return uploadResult;
        }

        if (file != null && file.Length > 0)
        {
            using var stream = file.OpenReadStream();
            var uploadParams = new ImageUploadParams
            {
                File = new FileDescription(file.FileName, stream),
                Transformation = new Transformation()
                    .Height(500).Width(500)
                    .Crop("fill").Gravity("face"),
                Folder = "citasapp-n8"
            };
            uploadResult = await _cloudinary.UploadAsync(uploadParams);
        }
        return uploadResult;
    }

    public async Task<DeletionResult> DeletePhotoAsync(string publicId)
    {
        if (!_configured)
        {
            return new DeletionResult
            {
                Error = new Error { Message = "Cloudinary no está configurado en el servidor." }
            };
        }

        var deleteParams = new DeletionParams(publicId);
        return await _cloudinary.DestroyAsync(deleteParams);
    }
}
