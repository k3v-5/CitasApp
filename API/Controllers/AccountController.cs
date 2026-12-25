using System.Security.Cryptography;
using System.Text;
using API.Data;
using API.DTOS;
using API.Entities;
using API.Extensions;
using API.Interfaces;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers
{
    public class AccountController : BaseApiController
    {
        private readonly DataContext _context;
        private readonly iTokenService _tokenService;
        private readonly IMapper _mapper;
        private readonly IPhotoService _photoService;
        private readonly ILogger<AccountController> _logger;

        private const string USER_PASSWORD_ERROR_MESSAGE = "Usuario o contraseña incorrectos";

        public AccountController(
            DataContext context,
            iTokenService tokenService,
            IMapper mapper,
            IPhotoService photoService,
            ILogger<AccountController> logger)
        {
            _context = context;
            _tokenService = tokenService;
            _mapper = mapper;
            _photoService = photoService;
            _logger = logger;
        }

        [HttpPost("register")]
        public async Task<ActionResult<UserDto>> Register(RegisterDto registerDto)
        {
            var normalizedUsername = registerDto.UserName.Trim().ToLower();
            var normalizedGender = registerDto.Gender?.Trim().ToLower();

            if (normalizedGender != "female" && normalizedGender != "male")
                return BadRequest("Género no válido. Selecciona 'female' o 'male'.");

            if (await UserExists(normalizedUsername))
                return BadRequest("Ya existe ese nombre de usuario");

            var user = _mapper.Map<AppUser>(registerDto);

            using var hmac = new HMACSHA512();

            user.UserName = normalizedUsername;
            user.KnownAs = registerDto.KnownAs.Trim();
            user.City = registerDto.City.Trim();
            user.Country = registerDto.Country.Trim();
            user.Gender = normalizedGender;
            user.PasswordHash = hmac.ComputeHash(Encoding.UTF8.GetBytes(registerDto.Password));
            user.PasswordSalt = hmac.Key;

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            return new UserDto
            {
                Username = user.UserName,
                Token = _tokenService.CreateToken(user),
                KnownAs = user.KnownAs,
                Gender = user.Gender
            };
        }

        [HttpPost("login")]
        public async Task<ActionResult<UserDto>> Login(LoginDto loginDto)
        {
            var normalizedUsername = loginDto.Username.Trim().ToLower();

            var user = await _context.Users
                .Include(p => p.Photos)
                .SingleOrDefaultAsync(x => x.UserName.ToLower() == normalizedUsername);

            if (user == null || user.PasswordHash == null || user.PasswordSalt == null)
                return Unauthorized(USER_PASSWORD_ERROR_MESSAGE);

            using var hmac = new HMACSHA512(user.PasswordSalt);
            var computedHash = hmac.ComputeHash(Encoding.UTF8.GetBytes(loginDto.Password));

            if (!CryptographicOperations.FixedTimeEquals(computedHash, user.PasswordHash))
                return Unauthorized(USER_PASSWORD_ERROR_MESSAGE);

            return new UserDto
            {
                Username = user.UserName,
                Token = _tokenService.CreateToken(user),
                PhotoUrl = user.Photos.FirstOrDefault(p => p.IsMain)?.Url,
                KnownAs = user.KnownAs,
                Gender = user.Gender
            };
        }

        [Authorize]
        [HttpPost("change-password")]
        public async Task<ActionResult> ChangePassword(ChangePasswordDto dto)
        {
            if (dto.CurrentPassword == dto.NewPassword)
                return BadRequest("La nueva contraseña debe ser diferente a la actual");

            var userId = User.GetUserId();
            var user = await _context.Users.FindAsync(userId);
            if (user == null) return NotFound();

            using var verifyHmac = new HMACSHA512(user.PasswordSalt);
            var currentHash = verifyHmac.ComputeHash(Encoding.UTF8.GetBytes(dto.CurrentPassword));
            if (!CryptographicOperations.FixedTimeEquals(currentHash, user.PasswordHash))
                return BadRequest("La contraseña actual no es correcta");

            using var newHmac = new HMACSHA512();
            user.PasswordHash = newHmac.ComputeHash(Encoding.UTF8.GetBytes(dto.NewPassword));
            user.PasswordSalt = newHmac.Key;

            if (await _context.SaveChangesAsync() > 0) return NoContent();
            return BadRequest("No se pudo actualizar la contraseña");
        }

        [Authorize]
        [HttpDelete]
        public async Task<ActionResult> DeleteAccount()
        {
            var userId = User.GetUserId();
            var user = await _context.Users
                .Include(u => u.Photos)
                .FirstOrDefaultAsync(u => u.Id == userId);
            if (user == null) return NotFound();

            foreach (var photo in user.Photos.Where(p => !string.IsNullOrEmpty(p.PublicId)))
            {
                var result = await _photoService.DeletePhotoAsync(photo.PublicId);
                if (result.Error != null)
                {
                    _logger.LogWarning(
                        "No se pudo eliminar la foto {PublicId} en Cloudinary al borrar la cuenta {UserId}: {Error}",
                        photo.PublicId, userId, result.Error.Message);
                }
            }

            var messages = await _context.Messages
                .Where(m => m.SenderId == userId || m.RecipientId == userId)
                .ToListAsync();
            _context.Messages.RemoveRange(messages);

            var likes = await _context.Likes
                .Where(l => l.SourceUserId == userId || l.TargetUserId == userId)
                .ToListAsync();
            _context.Likes.RemoveRange(likes);

            _context.Users.Remove(user);

            if (await _context.SaveChangesAsync() > 0) return NoContent();
            return BadRequest("No se pudo eliminar la cuenta");
        }

        private async Task<bool> UserExists(string username)
        {
            var normalizedUsername = username.Trim().ToLower();
            return await _context.Users.AnyAsync(x => x.UserName.ToLower() == normalizedUsername);
        }
    }
}
