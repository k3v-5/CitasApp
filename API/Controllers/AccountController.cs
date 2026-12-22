using System.Security.Cryptography;
using System.Text;
using API.Data;
using API.DTOS;
using API.Entities;
using API.Interfaces;
using AutoMapper;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace API.Controllers
{
    public class AccountController : BaseApiController
    {
        private readonly DataContext _context;
        private readonly iTokenService _tokenService;
        private readonly IMapper _mapper;

        private const string USER_PASSWORD_ERROR_MESSAGE = "Usuario o contraseña incorrectos";

        public AccountController(DataContext context, iTokenService tokenService, IMapper mapper)
        {
            _context = context;
            _tokenService = tokenService;
            _mapper = mapper;
        }

        [HttpPost("register")]
        public async Task<ActionResult<UserDto>> Register(RegisterDto registerDto)
        {
            var normalizedUsername = registerDto.UserName.Trim().ToLower();

            if (await UserExists(normalizedUsername))
                return BadRequest("Ya existe ese nombre de usuario");

            var user = _mapper.Map<AppUser>(registerDto);

            using var hmac = new HMACSHA512();

            user.UserName = normalizedUsername;
            user.Gender = registerDto.Gender?.Trim().ToLower();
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

        private async Task<bool> UserExists(string username)
        {
            var normalizedUsername = username.Trim().ToLower();
            return await _context.Users.AnyAsync(x => x.UserName.ToLower() == normalizedUsername);
        }
    }
}