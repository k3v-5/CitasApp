using API.DTOs;
using API.Entities;
using API.Extensions;
using API.Helpers;
using API.Interfaces;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers;

[Authorize]
public class MessagesController : BaseApiController
{
    private readonly IUserRepository _userRepository;
    private readonly IMessageRepository _messageRepository;
    private readonly IMapper _mapper;

    public MessagesController(IUserRepository userRepository, IMessageRepository messageRepository, IMapper mapper)
    {
        _userRepository = userRepository;
        _messageRepository = messageRepository;
        _mapper = mapper;
    }

    [HttpPost]
    public async Task<ActionResult<MessageDto>> CreateMessage(CreateMessageDto cm)
    {
        var username = User.GetUsername();

        if (string.IsNullOrWhiteSpace(cm?.RecipientUsername) || string.IsNullOrWhiteSpace(cm.Content))
        {
            return BadRequest("Destinatario y contenido son requeridos");
        }

        if (string.Equals(username, cm.RecipientUsername, StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest("No te puedes enviar mensajes a ti mismo");
        }

        var sender = await _userRepository.GetUserByUsernameAsync(username);
        var recipient = await _userRepository.GetUserByUsernameAsync(cm.RecipientUsername);

        if (sender == null) return Unauthorized();
        if (recipient == null) return NotFound();

        var message = new Message
        {
            Sender = sender,
            Recipient = recipient,
            SenderUsername = sender.UserName,
            RecipientUsername = recipient.UserName,
            Content = cm.Content.Trim()
        };

        _messageRepository.AddMessage(message);

        if (await _messageRepository.SaveAllAsync())
        {
            return Ok(_mapper.Map<MessageDto>(message));
        }

        return BadRequest("Ocurrió un error al enviar el mensaje");
    }

    [HttpGet]
    public async Task<ActionResult<PagedList<MessageDto>>> GetMessagesForUser
        ([FromQuery] MessageParams mp)
    {
        mp.Username = User.GetUsername();
        var messages = await _messageRepository.GetMessagesForUserAsync(mp);

        Response.AddPaginationHeader(
            new PaginationHeader(
                messages.CurrentPage,
                messages.PageSize,
                messages.TotalCount,
                messages.TotalPages
        ));

        return messages;
    }
    [HttpGet("unread-count")]
    public async Task<ActionResult<object>> GetUnreadCount()
    {
        var count = await _messageRepository.GetUnreadCountAsync(User.GetUsername());
        return Ok(new { count });
    }

    [HttpGet("thread/{username}")]
    public async Task<ActionResult<IEnumerable<MessageDto>>> GetMessageThread(string username)
    {
        var currentUsername = User.GetUsername();

        return Ok(await _messageRepository.GetMessageThreadAsync(currentUsername, username));
    }
     [HttpDelete("{id}")]
    public async Task<ActionResult> DeleteMessageAsync(int id)
    {
        var username = User.GetUsername();
        var message = await _messageRepository.GetMessageAsync(id);

        if (message == null) return NotFound();

        if (!string.Equals(message.SenderUsername, username, StringComparison.OrdinalIgnoreCase) &&
            !string.Equals(message.RecipientUsername, username, StringComparison.OrdinalIgnoreCase))
            return Unauthorized();

        if (string.Equals(message.SenderUsername, username, StringComparison.OrdinalIgnoreCase))
            message.SenderDeleted = true;
        if (string.Equals(message.RecipientUsername, username, StringComparison.OrdinalIgnoreCase))
            message.RecipientDeleted = true;

        if (message.SenderDeleted && message.RecipientDeleted)
        {
            _messageRepository.DeleteMessage(message);
        }

        if (await _messageRepository.SaveAllAsync()) return Ok();

        return BadRequest("No se pudo borrar el mensaje");
    }
}