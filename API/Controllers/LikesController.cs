using API.DTOs;
using API.Entities;
using API.Extensions;
using API.Helpers;
using API.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers;

[Authorize]
public class LikesController : BaseApiController
{
    private readonly IUserRepository _userRepository;
    private readonly ILikesRepository _likesRepository;

    public LikesController(IUserRepository userRepository, ILikesRepository likesRepository)
    {
        _userRepository = userRepository;
        _likesRepository = likesRepository;
    }

    [HttpGet("ids")]
    public async Task<ActionResult<IEnumerable<string>>> GetLikedUsernames()
    {
        var userId = User.GetUserId();
        return Ok(await _likesRepository.GetLikedUsernamesAsync(userId));
    }

    [HttpPost("{username}")]
    public async Task<ActionResult> AddLike(string username)
    {
        var sourceUserId = User.GetUserId();
        var likedUser = await _userRepository.GetUserByUsernameAsync(username);
        var sourceUser = await _likesRepository.GetUserWithLikesAsync(sourceUserId);

        if (sourceUser == null) return Unauthorized();
        if (likedUser == null) return NotFound();

        if (string.Equals(sourceUser.UserName, username, StringComparison.OrdinalIgnoreCase))
            return BadRequest("No le puedes dar Like a tu usuario");

        var userLike = await _likesRepository.GetUserLikeAsync(sourceUserId, likedUser.Id);
        if (userLike != null) return BadRequest("Ya le has dado Like a este usuario");

        userLike = new UserLike
        {
            SourceUserId = sourceUserId,
            TargetUserId = likedUser.Id
        };

        sourceUser.LikedUsers.Add(userLike);

        var reciprocal = await _likesRepository.GetUserLikeAsync(likedUser.Id, sourceUserId);

        if (await _userRepository.SaveAllAsync())
        {
            return Ok(new { isMatch = reciprocal != null });
        }

        return BadRequest("Ha ocurrido un error");
    }

    [HttpDelete("{username}")]
    public async Task<ActionResult> RemoveLike(string username)
    {
        var sourceUserId = User.GetUserId();
        var likedUser = await _userRepository.GetUserByUsernameAsync(username);
        if (likedUser == null) return NotFound();

        var existingLike = await _likesRepository.GetUserLikeAsync(sourceUserId, likedUser.Id);
        if (existingLike == null) return NotFound("No habías dado Like a este usuario");

        _likesRepository.RemoveLike(existingLike);

        if (await _userRepository.SaveAllAsync()) return NoContent();

        return BadRequest("No se pudo quitar el Like");
    }

    [HttpGet]
    public async Task<ActionResult<PagedList<LikeDto>>> GetUserLikes([FromQuery] LikesParams lp)
    {
        lp.UserId = User.GetUserId();

        var users = await _likesRepository.GetUserLikesAsync(lp);

        Response.AddPaginationHeader(
            new PaginationHeader(
                users.CurrentPage, users.PageSize, users.TotalCount, users.TotalPages
            ));
        return Ok(users);
    }
}
