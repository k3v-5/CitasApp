namespace API.SignalR;

public class PresenceTracker
{
    private static readonly Dictionary<string, List<string>> OnlineUsers = new(StringComparer.OrdinalIgnoreCase);
    private static readonly object LockObj = new();

    public Task<bool> UserConnected(string username, string connectionId)
    {
        var isOnline = false;
        var key = username.ToLowerInvariant();
        lock (LockObj)
        {
            if (OnlineUsers.TryGetValue(key, out var connections))
            {
                connections.Add(connectionId);
            }
            else
            {
                OnlineUsers[key] = [connectionId];
                isOnline = true;
            }
        }
        return Task.FromResult(isOnline);
    }

    public Task<bool> UserDisconnected(string username, string connectionId)
    {
        var isOffline = false;
        var key = username.ToLowerInvariant();
        lock (LockObj)
        {
            if (!OnlineUsers.TryGetValue(key, out var connections))
            {
                return Task.FromResult(false);
            }

            connections.Remove(connectionId);
            if (connections.Count == 0)
            {
                OnlineUsers.Remove(key);
                isOffline = true;
            }
        }
        return Task.FromResult(isOffline);
    }

    public Task<string[]> GetOnlineUsers()
    {
        string[] onlineUsers;
        lock (LockObj)
        {
            onlineUsers = OnlineUsers.Keys.OrderBy(k => k).ToArray();
        }
        return Task.FromResult(onlineUsers);
    }

    public Task<List<string>> GetConnectionsForUser(string username)
    {
        List<string> connectionIds;
        var key = username.ToLowerInvariant();
        lock (LockObj)
        {
            connectionIds = OnlineUsers.TryGetValue(key, out var list)
                ? [.. list]
                : [];
        }
        return Task.FromResult(connectionIds);
    }
}
