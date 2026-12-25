using API.DTOs;
using API.Entities;
using API.Helpers;
using API.Interfaces;
using AutoMapper;
using AutoMapper.QueryableExtensions;
using Microsoft.EntityFrameworkCore;

namespace API.Data;

public class MessageRepository : IMessageRepository
{
    private readonly DataContext _context;
    private readonly IMapper _mapper;

    public MessageRepository(DataContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }

    public void AddMessage(Message message)
    {
        _context.Messages.Add(message);
    }

    public void DeleteMessage(Message message)
    {
        _context.Messages.Remove(message);
    }

    public async Task<Message> GetMessageAsync(int id)
    {
        return await _context.Messages.FindAsync(id);
    }

    public async Task<int> GetUnreadCountAsync(string username)
    {
        if (string.IsNullOrWhiteSpace(username)) return 0;
        var normalized = username.Trim().ToLower();
        return await _context.Messages
            .CountAsync(m =>
                m.RecipientUsername.ToLower() == normalized &&
                !m.RecipientDeleted &&
                m.DateRead == null);
    }

    public async Task<PagedList<MessageDto>> GetMessagesForUserAsync(MessageParams mp)
    {
        var query = _context.Messages
            .OrderByDescending(m => m.MessageSent)
            .AsQueryable();

        query = (mp.Container ?? "unread").Trim().ToLowerInvariant() switch
        {
            "inbox" => query.Where(u => u.RecipientUsername.ToLower() == mp.Username.ToLower()
                && u.RecipientDeleted == false),
            "outbox" => query.Where(u => u.SenderUsername.ToLower() == mp.Username.ToLower()
                && u.SenderDeleted == false),
            _ => query.Where(u => u.RecipientUsername.ToLower() == mp.Username.ToLower()
                && u.RecipientDeleted == false && u.DateRead == null)
        };

        var messages = query.ProjectTo<MessageDto>(_mapper.ConfigurationProvider);

        return await PagedList<MessageDto>
            .CreateAsync(messages, mp.PageNumber, mp.PageSize);
    }

    public async Task<IEnumerable<MessageDto>> GetMessageThreadAsync(string currentUserName, string recipientUserName)
    {
        var current = currentUserName?.Trim().ToLower();
        var recipient = recipientUserName?.Trim().ToLower();

        var messages = await _context.Messages
            .Include(u => u.Sender).ThenInclude(p => p.Photos)
            .Include(u => u.Recipient).ThenInclude(p => p.Photos)
            .Where(m =>
                (m.RecipientUsername.ToLower() == current && !m.RecipientDeleted && m.SenderUsername.ToLower() == recipient) ||
                (m.RecipientUsername.ToLower() == recipient && !m.SenderDeleted && m.SenderUsername.ToLower() == current)
            )
            .OrderBy(m => m.MessageSent)
            .ToListAsync();

        var unreadMessages = messages
            .Where(m => m.DateRead == null && string.Equals(m.RecipientUsername, currentUserName, StringComparison.OrdinalIgnoreCase))
            .ToList();

        if (unreadMessages.Count > 0)
        {
            foreach (var message in unreadMessages)
            {
                message.DateRead = DateTime.UtcNow;
            }

            await _context.SaveChangesAsync();
        }

        return _mapper.Map<IEnumerable<MessageDto>>(messages);
    }

    public async Task<bool> SaveAllAsync()
    {
        return await _context.SaveChangesAsync() > 0;
    }
}
