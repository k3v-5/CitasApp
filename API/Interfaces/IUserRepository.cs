using API.DTOS;
using API.Entities;
using API.Helpers;

namespace API.Interfaces;
public interface IUserRepository

{
    Task<MemberDto> GetMemberAsync(string username);
    Task<PagedList<MemberDto>> GetMembersAsync(UserParams userParams);    Task<AppUser> GetUserByIdAsync(int id);
    Task<AppUser> GetUserByUsernameAsync(string username);
    Task<IEnumerable<AppUser>> GetUsersAsync();
    Task<bool> SaveAllAsync();
    bool HasChanges();
    void Update(AppUser user);
}