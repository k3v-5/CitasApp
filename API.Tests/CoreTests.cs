using System.IdentityModel.Tokens.Jwt;
using System.Text;
using API.Entities;
using API.Extensions;
using API.Helpers;
using API.Services;
using API.SignalR;
using Microsoft.Extensions.Configuration;

namespace API.Tests;

public class CoreTests
{
    [Fact]
    public void CalculateAge_SubtractsYearWhenBirthdayNotReached()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var dob = today.AddYears(-25).AddDays(1);
        Assert.Equal(24, dob.CalculateAge());
    }

    [Fact]
    public void CalculateAge_ReturnsExactAgeOnBirthday()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var dob = today.AddYears(-30);
        Assert.Equal(30, dob.CalculateAge());
    }

    [Fact]
    public void PaginationParams_ClampsPageSizeToMaximum50()
    {
        var p = new PaginationParams { PageSize = 500 };
        Assert.Equal(50, p.PageSize);
    }

    [Fact]
    public void TokenService_ThrowsWhenTokenKeyTooShort()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["TokenKey"] = "short-key" })
            .Build();

        Assert.Throws<InvalidOperationException>(() => new TokenService(config));
    }

    [Fact]
    public void TokenService_CreatesValidJwtWithClaims()
    {
        var key = Convert.ToBase64String(Encoding.UTF8.GetBytes(new string('k', 72)));
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["TokenKey"] = key })
            .Build();

        var service = new TokenService(config);
        var user = new AppUser { Id = 42, UserName = "misty" };
        var token = service.CreateToken(user);

        var parsed = new JwtSecurityTokenHandler().ReadJwtToken(token);
        Assert.Contains(parsed.Claims, c => c.Type == JwtRegisteredClaimNames.NameId && c.Value == "42");
        Assert.Contains(parsed.Claims, c => c.Type == JwtRegisteredClaimNames.UniqueName && c.Value == "misty");
    }

    [Fact]
    public async Task PresenceTracker_TracksMultipleConnectionsPerUser()
    {
        var tracker = new PresenceTracker();
        var user = "tracker-test-" + Guid.NewGuid().ToString("N");

        var firstOnline = await tracker.UserConnected(user, "conn-1");
        var secondOnline = await tracker.UserConnected(user, "conn-2");
        var connections = await tracker.GetConnectionsForUser(user);
        var stillOnline = await tracker.UserDisconnected(user, "conn-1");
        var nowOffline = await tracker.UserDisconnected(user, "conn-2");

        Assert.True(firstOnline);
        Assert.False(secondOnline);
        Assert.Equal(2, connections.Count);
        Assert.False(stillOnline);
        Assert.True(nowOffline);
    }

    [Fact]
    public void MessageHub_GetGroupName_IsSymmetricAndCollisionFree()
    {
        var ab = MessageHub.GetGroupName("Misty", "Carroll");
        var ba = MessageHub.GetGroupName("carroll", "misty");
        Assert.Equal(ab, ba);

        // Ensure hyphen/separator collisions cannot happen
        var pair1 = MessageHub.GetGroupName("a-b", "c");
        var pair2 = MessageHub.GetGroupName("a", "b-c");
        Assert.NotEqual(pair1, pair2);
    }
}
