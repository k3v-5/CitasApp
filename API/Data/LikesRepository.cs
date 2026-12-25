using API.DTOs;
using API.Entities;
using API.Extensions;
using API.Helpers;
using API.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace API.Data;

public class LikesRepository : ILikesRepository
{
    private readonly DataContext _context;

    public LikesRepository(DataContext context)
    {
        _context = context;
    }

    public async Task<UserLike> GetUserLikeAsync(int sourceUserId, int targetUserId)
    {
        return await _context.Likes.FindAsync(sourceUserId, targetUserId);
    }

    public async Task<IEnumerable<string>> GetLikedUsernamesAsync(int sourceUserId)
    {
        return await _context.Likes
            .Where(l => l.SourceUserId == sourceUserId)
            .Select(l => l.TargetUser.UserName.ToLower())
            .ToListAsync();
    }

    public void RemoveLike(UserLike like)
    {
        _context.Likes.Remove(like);
    }

    public async Task<PagedList<LikeDto>> GetUserLikesAsync(LikesParams lp)
    {
        var users = _context.Users.OrderBy(u => u.UserName).AsQueryable();
        var likes = _context.Likes.AsQueryable();

        var predicate = (lp.Predicate ?? "liked").Trim().ToLowerInvariant();

        if (predicate == "liked")
        {
            likes = likes.Where(like => like.SourceUserId == lp.UserId);
            users = likes.Select(like => like.TargetUser);
        }
        else if (predicate == "likedby")
        {
            likes = likes.Where(like => like.TargetUserId == lp.UserId);
            users = likes.Select(like => like.SourceUser);
        }
        else if (predicate == "matches")
        {
            var likedByMe = _context.Likes
                .Where(l => l.SourceUserId == lp.UserId)
                .Select(l => l.TargetUserId);
            var likedMe = _context.Likes
                .Where(l => l.TargetUserId == lp.UserId)
                .Select(l => l.SourceUserId);

            users = users.Where(u => likedByMe.Contains(u.Id) && likedMe.Contains(u.Id));
        }
        else
        {
            users = users.Where(_ => false);
        }

        var likedUsers = users.Select(user => new LikeDto
        {
            UserName = user.UserName,
            KnownAs = user.KnownAs,
            Age = user.DateofBirth.CalculateAge(),
            PhotoUrl = user.Photos.FirstOrDefault(x => x.IsMain).Url,
            City = user.City,
            Id = user.Id
        });

        return await PagedList<LikeDto>.CreateAsync(likedUsers, lp.PageNumber, lp.PageSize);
    }

    public async Task<AppUser> GetUserWithLikesAsync(int userId)
    {
        return await _context.Users
            .Include(x => x.LikedUsers)
            .FirstOrDefaultAsync(x => x.Id == userId);
    }
}
