using API.DTOS;
using API.Entities;
using API.Helpers;
using API.Interfaces;
using AutoMapper;
using AutoMapper.QueryableExtensions;
using Microsoft.EntityFrameworkCore;

namespace API.Data
{
    public class UserRepository : IUserRepository
    {
        private readonly DataContext _context;
        private readonly IMapper _mapper;

        public UserRepository(DataContext context, IMapper mapper)
        {
            _context = context;
            _mapper = mapper;
        }

        public async Task<MemberDto> GetMemberAsync(string username)
        {
            if (string.IsNullOrWhiteSpace(username)) return null;
            var normalizedUsername = username.Trim().ToLower();
            return await _context.Users
                .Where(x => x.UserName.ToLower() == normalizedUsername)
                .ProjectTo<MemberDto>(_mapper.ConfigurationProvider)
                .SingleOrDefaultAsync();
        }

        public async Task<PagedList<MemberDto>> GetMembersAsync(UserParams userParams)
        {
            var query = _context.Users.AsQueryable();

            if (!string.IsNullOrWhiteSpace(userParams.CurrentUsername))
            {
                var current = userParams.CurrentUsername.ToLower();
                query = query.Where(u => u.UserName.ToLower() != current);
            }

            if (!string.IsNullOrWhiteSpace(userParams.Gender) &&
                !string.Equals(userParams.Gender.Trim(), "all", StringComparison.OrdinalIgnoreCase))
            {
                var gender = userParams.Gender.Trim().ToLower();
                query = query.Where(u => u.Gender.ToLower() == gender);
            }

            if (!string.IsNullOrWhiteSpace(userParams.Search))
            {
                var term = userParams.Search.Trim().ToLower();
                query = query.Where(u =>
                    (u.City != null && u.City.ToLower().Contains(term)) ||
                    (u.Country != null && u.Country.ToLower().Contains(term)) ||
                    (u.KnownAs != null && u.KnownAs.ToLower().Contains(term)) ||
                    (u.Interests != null && u.Interests.ToLower().Contains(term)));
            }

            var minAge = Math.Clamp(userParams.MinAge, 18, 120);
            var maxAge = Math.Clamp(userParams.MaxAge, minAge, 120);
            var today = DateTime.UtcNow.Date;
            var minDob = DateOnly.FromDateTime(today.AddYears(-maxAge - 1));
            var maxDob = DateOnly.FromDateTime(today.AddYears(-minAge));

            query = query.Where(u => u.DateofBirth >= minDob && u.DateofBirth <= maxDob);
            query = (userParams.OrderBy ?? "lastActive").ToLowerInvariant() switch
            {
                "created" => query.OrderByDescending(u => u.Created),
                "dob" => query.OrderByDescending(u => u.DateofBirth),
                _ => query.OrderByDescending(u => u.LastActive)
            };

            return await PagedList<MemberDto>.CreateAsync(
                query.AsNoTracking().ProjectTo<MemberDto>(_mapper.ConfigurationProvider),
                Math.Max(1, userParams.PageNumber),
                Math.Max(1, userParams.PageSize));
        }

        public async Task<AppUser> GetUserByIdAsync(int id)
        {
            return await _context.Users.FindAsync(id);
        }

        public async Task<AppUser> GetUserByUsernameAsync(string username)
        {
            if (string.IsNullOrWhiteSpace(username)) return null;
            var normalizedUsername = username.Trim().ToLower();
            return await _context.Users
                .Include(p => p.Photos)
                .SingleOrDefaultAsync(u => u.UserName.ToLower() == normalizedUsername);
        }

        public async Task<IEnumerable<AppUser>> GetUsersAsync()
        {
            return await _context.Users
                .Include(p => p.Photos)
                .ToListAsync();
        }

        public async Task<bool> SaveAllAsync()
        {
            return await _context.SaveChangesAsync() > 0;
        }

        public bool HasChanges()
        {
            return _context.ChangeTracker.HasChanges();
        }

        public void Update(AppUser user)
        {
            _context.Entry(user).State = EntityState.Modified;
        }
    }
}
