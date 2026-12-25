using System.Collections.Concurrent;
using API.DTOs;
using API.Entities;
using API.Extensions;
using API.Interfaces;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace API.SignalR;

[Authorize]
public class MessageHub : Hub
{
    private static readonly ConcurrentDictionary<string, HashSet<string>> GroupUsers = new();
    private static readonly ConcurrentDictionary<string, (string Group, string Username)> ConnectionMeta = new();

    private readonly IMessageRepository _messageRepository;
    private readonly IUserRepository _userRepository;
    private readonly IMapper _mapper;
    private readonly IHubContext<PresenceHub> _presenceHub;
    private readonly PresenceTracker _tracker;

    public MessageHub(
        IMessageRepository messageRepository,
        IUserRepository userRepository,
        IMapper mapper,
        IHubContext<PresenceHub> presenceHub,
        PresenceTracker tracker)
    {
        _messageRepository = messageRepository;
        _userRepository = userRepository;
        _mapper = mapper;
        _presenceHub = presenceHub;
        _tracker = tracker;
    }

    public override async Task OnConnectedAsync()
    {
        var httpContext = Context.GetHttpContext();
        var otherUser = httpContext?.Request.Query["user"].ToString();
        var currentUser = Context.User.GetUsername();

        if (string.IsNullOrWhiteSpace(otherUser))
        {
            throw new HubException("Falta el parámetro de usuario.");
        }

        if (string.Equals(currentUser, otherUser, StringComparison.OrdinalIgnoreCase))
        {
            throw new HubException("No puedes iniciar un chat contigo mismo.");
        }

        var recipient = await _userRepository.GetUserByUsernameAsync(otherUser);
        if (recipient == null)
        {
            throw new HubException("No se encontró el usuario.");
        }

        var groupName = GetGroupName(currentUser, recipient.UserName);
        await Groups.AddToGroupAsync(Context.ConnectionId, groupName);

        var currentKey = currentUser.ToLowerInvariant();
        ConnectionMeta[Context.ConnectionId] = (groupName, currentKey);
        var users = GroupUsers.GetOrAdd(groupName, _ => []);
        lock (users)
        {
            users.Add(currentKey);
        }

        var messages = (await _messageRepository.GetMessageThreadAsync(currentUser, recipient.UserName)).ToList();
        await Clients.Caller.SendAsync("ReceiveMessageThread", messages);
        await Clients.OthersInGroup(groupName).SendAsync("MessagesMarkedRead", DateTime.UtcNow);
    }

    public override async Task OnDisconnectedAsync(Exception exception)
    {
        if (ConnectionMeta.TryRemove(Context.ConnectionId, out var meta))
        {
            if (GroupUsers.TryGetValue(meta.Group, out var users))
            {
                lock (users)
                {
                    users.Remove(meta.Username);
                    if (users.Count == 0)
                    {
                        GroupUsers.TryRemove(meta.Group, out _);
                    }
                }
            }
        }

        await base.OnDisconnectedAsync(exception);
    }

    public async Task SendMessage(CreateMessageDto createMessageDto)
    {
        var username = Context.User.GetUsername();

        if (string.IsNullOrWhiteSpace(createMessageDto?.RecipientUsername) ||
            string.IsNullOrWhiteSpace(createMessageDto.Content))
        {
            throw new HubException("Destinatario y contenido son requeridos.");
        }

        var trimmedContent = createMessageDto.Content.Trim();
        if (trimmedContent.Length > 1000)
        {
            throw new HubException("El mensaje no puede superar los 1000 caracteres.");
        }

        if (string.Equals(username, createMessageDto.RecipientUsername, StringComparison.OrdinalIgnoreCase))
        {
            throw new HubException("No te puedes enviar mensajes a ti mismo.");
        }

        var sender = await _userRepository.GetUserByUsernameAsync(username);
        var recipient = await _userRepository.GetUserByUsernameAsync(createMessageDto.RecipientUsername);

        if (sender == null || recipient == null)
        {
            throw new HubException("No se encontró el usuario.");
        }

        var message = new Message
        {
            Sender = sender,
            Recipient = recipient,
            SenderUsername = sender.UserName,
            RecipientUsername = recipient.UserName,
            Content = trimmedContent
        };

        var groupName = GetGroupName(sender.UserName, recipient.UserName);
        var recipientInGroup = false;
        if (GroupUsers.TryGetValue(groupName, out var activeUsers))
        {
            lock (activeUsers)
            {
                recipientInGroup = activeUsers.Contains(recipient.UserName.ToLowerInvariant());
            }
        }

        if (recipientInGroup)
        {
            message.DateRead = DateTime.UtcNow;
        }

        _messageRepository.AddMessage(message);

        if (await _messageRepository.SaveAllAsync())
        {
            var dto = _mapper.Map<MessageDto>(message);
            await Clients.Group(groupName).SendAsync("NewMessage", dto);

            if (!recipientInGroup)
            {
                var connections = await _tracker.GetConnectionsForUser(recipient.UserName);
                if (connections.Count > 0)
                {
                    await _presenceHub.Clients.Clients(connections).SendAsync("NewMessageReceived", new
                    {
                        username = sender.UserName,
                        knownAs = sender.KnownAs,
                        content = message.Content
                    });
                }
            }
        }
    }

    public static string GetGroupName(string caller, string other)
    {
        var a = caller.Trim().ToLowerInvariant();
        var b = other.Trim().ToLowerInvariant();
        var left = string.CompareOrdinal(a, b) < 0 ? a : b;
        var right = string.CompareOrdinal(a, b) < 0 ? b : a;
        return $"{left.Length}_{left}|{right.Length}_{right}";
    }
}
