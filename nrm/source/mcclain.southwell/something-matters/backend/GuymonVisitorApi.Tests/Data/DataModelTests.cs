using GuymonVisitorApi.Data;
using GuymonVisitorApi.Data.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace GuymonVisitorApi.Tests.Data;

public class DataModelTests : IDisposable
{
    private readonly AppDbContext _db;

    public DataModelTests()
    {
        var sp = new ServiceCollection()
            .AddEntityFrameworkInMemoryDatabase()
            .BuildServiceProvider();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase($"DataModelTests_{Guid.NewGuid()}")
            .UseInternalServiceProvider(sp)
            .Options;

        _db = new AppDbContext(options);
        _db.Database.EnsureCreated();
    }

    public void Dispose() => _db.Dispose();

    [Fact]
    public void DbContext_Creates_All_Three_Tables()
    {
        Assert.NotNull(_db.Visitors);
        Assert.NotNull(_db.Contacts);
        Assert.NotNull(_db.Purposes);
    }

    [Fact]
    public void Seed_Data_Has_Six_Purposes()
    {
        var purposes = _db.Purposes.ToList();
        Assert.Equal(6, purposes.Count);
    }

    [Fact]
    public void Seed_Data_Has_Four_Contacts_One_Inactive()
    {
        var contacts = _db.Contacts.ToList();
        Assert.Equal(4, contacts.Count);
        Assert.Single(contacts.Where(c => !c.IsActive));
    }

    [Fact]
    public void Visitor_Requires_FirstName()
    {
        var visitor = new Visitor
        {
            FirstName = null!,
            LastName = "Smith",
            Company = "Acme",
            PurposeId = 1,
            HostContactId = 1,
            SignInDate = DateOnly.FromDateTime(DateTime.UtcNow),
            SignInTime = TimeOnly.FromDateTime(DateTime.UtcNow)
        };
        _db.Visitors.Add(visitor);

        // InMemory doesn't enforce constraints, so validate via model metadata
        var entry = _db.Entry(visitor);
        var firstNameProp = entry.Property(v => v.FirstName);
        Assert.True(firstNameProp.Metadata.IsNullable == false);
    }

    [Fact]
    public void Visitor_Requires_LastName()
    {
        var entry = _db.Entry(new Visitor());
        var prop = entry.Property(v => v.LastName);
        Assert.False(prop.Metadata.IsNullable);
    }

    [Fact]
    public void Visitor_Requires_Company()
    {
        var entry = _db.Entry(new Visitor());
        var prop = entry.Property(v => v.Company);
        Assert.False(prop.Metadata.IsNullable);
    }

    [Fact]
    public void Visitor_Has_FK_To_Purpose()
    {
        var visitor = new Visitor
        {
            FirstName = "John",
            LastName = "Doe",
            Company = "Acme",
            PurposeId = 1,
            HostContactId = 1,
            SignInDate = DateOnly.FromDateTime(DateTime.UtcNow),
            SignInTime = TimeOnly.FromDateTime(DateTime.UtcNow)
        };

        _db.Visitors.Add(visitor);
        _db.SaveChanges();

        var loaded = _db.Visitors.Include(v => v.Purpose).First(v => v.Id == visitor.Id);
        Assert.NotNull(loaded.Purpose);
        Assert.Equal("Meeting", loaded.Purpose.Name);
    }

    [Fact]
    public void Visitor_Has_FK_To_Contact()
    {
        var visitor = new Visitor
        {
            FirstName = "Jane",
            LastName = "Doe",
            Company = "Acme",
            PurposeId = 1,
            HostContactId = 1,
            SignInDate = DateOnly.FromDateTime(DateTime.UtcNow),
            SignInTime = TimeOnly.FromDateTime(DateTime.UtcNow)
        };

        _db.Visitors.Add(visitor);
        _db.SaveChanges();

        var loaded = _db.Visitors.Include(v => v.HostContact).First(v => v.Id == visitor.Id);
        Assert.NotNull(loaded.HostContact);
        Assert.Equal("Sarah Martinez", loaded.HostContact.FullName);
    }

    [Fact]
    public void Contact_Email_Has_Unique_Index()
    {
        var contactType = _db.Model.FindEntityType(typeof(Contact))!;
        var emailIndex = contactType.GetIndexes()
            .FirstOrDefault(i => i.Properties.Any(p => p.Name == "Email"));

        Assert.NotNull(emailIndex);
        Assert.True(emailIndex.IsUnique);
    }
}
