using FluentAssertions;
using NSubstitute;
using StarLog.Api.DTOs.Projects;
using StarLog.Api.Models;
using StarLog.Api.Repositories;
using StarLog.Api.Services;
using Xunit;

namespace StarLog.Api.Tests.Services;

public class ProjectServiceTests
{
    private readonly IProjectRepository _projectRepository;
    private readonly ProjectService _sut;

    public ProjectServiceTests()
    {
        _projectRepository = Substitute.For<IProjectRepository>();
        _projectRepository.GetActualHoursByProjectAsync()
            .Returns(new Dictionary<int, decimal>());
        _sut = new ProjectService(_projectRepository);
    }

    private static Project CreateProject(int id, string name, bool isActive = true)
    {
        return new Project
        {
            Id = id,
            Name = name,
            IsActive = isActive,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
    }

    // ── GetProjectsAsync ──

    [Fact]
    public async Task GetProjectsAsync_ActiveOnlyByDefault()
    {
        var activeProjects = new List<Project>
        {
            CreateProject(1, "Project A"),
            CreateProject(2, "Project B")
        };
        _projectRepository.GetAllAsync(false).Returns(activeProjects);

        var result = await _sut.GetProjectsAsync(includeInactive: false);

        result.Should().HaveCount(2);
        result.Should().AllSatisfy(p => p.IsActive.Should().BeTrue());
        await _projectRepository.Received(1).GetAllAsync(false);
    }

    [Fact]
    public async Task GetProjectsAsync_IncludeInactiveShowsAll()
    {
        var allProjects = new List<Project>
        {
            CreateProject(1, "Project A"),
            CreateProject(2, "Project B", isActive: false)
        };
        _projectRepository.GetAllAsync(true).Returns(allProjects);

        var result = await _sut.GetProjectsAsync(includeInactive: true);

        result.Should().HaveCount(2);
        await _projectRepository.Received(1).GetAllAsync(true);
    }

    // ── CreateProjectAsync ──

    [Fact]
    public async Task CreateProjectAsync_Success()
    {
        _projectRepository.GetByNameAsync("New Project").Returns((Project?)null);
        var dto = new CreateProjectDto { Name = "New Project" };

        var result = await _sut.CreateProjectAsync(dto);

        result.Should().NotBeNull();
        result.Name.Should().Be("New Project");
        result.IsActive.Should().BeTrue();
        await _projectRepository.Received(1).AddAsync(Arg.Is<Project>(p => p.Name == "New Project"));
    }

    [Fact]
    public async Task CreateProjectAsync_ThrowsOnDuplicateName()
    {
        var existing = CreateProject(1, "Existing");
        _projectRepository.GetByNameAsync("Existing").Returns(existing);
        var dto = new CreateProjectDto { Name = "Existing" };

        var act = () => _sut.CreateProjectAsync(dto);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*'Existing'*already exists*");
    }

    // ── UpdateProjectAsync ──

    [Fact]
    public async Task UpdateProjectAsync_Success()
    {
        var project = CreateProject(1, "Old Name");
        _projectRepository.GetByIdAsync(1).Returns(project);
        _projectRepository.GetByNameAsync("New Name").Returns((Project?)null);
        var dto = new UpdateProjectDto { Name = "New Name" };

        var result = await _sut.UpdateProjectAsync(1, dto);

        result.Should().NotBeNull();
        result!.Name.Should().Be("New Name");
        await _projectRepository.Received(1).UpdateAsync(Arg.Is<Project>(p => p.Name == "New Name"));
    }

    [Fact]
    public async Task UpdateProjectAsync_ReturnsNull_WhenNotFound()
    {
        _projectRepository.GetByIdAsync(99).Returns((Project?)null);
        var dto = new UpdateProjectDto { Name = "Whatever" };

        var result = await _sut.UpdateProjectAsync(99, dto);

        result.Should().BeNull();
    }

    [Fact]
    public async Task UpdateProjectAsync_ThrowsOnDuplicateName()
    {
        var project = CreateProject(1, "Project A");
        var otherProject = CreateProject(2, "Taken Name");
        _projectRepository.GetByIdAsync(1).Returns(project);
        _projectRepository.GetByNameAsync("Taken Name").Returns(otherProject);
        var dto = new UpdateProjectDto { Name = "Taken Name" };

        var act = () => _sut.UpdateProjectAsync(1, dto);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*'Taken Name'*already exists*");
    }

    [Fact]
    public async Task UpdateProjectAsync_AllowsSameNameForSameProject()
    {
        var project = CreateProject(1, "Same Name");
        _projectRepository.GetByIdAsync(1).Returns(project);
        _projectRepository.GetByNameAsync("Same Name").Returns(project);
        var dto = new UpdateProjectDto { Name = "Same Name" };

        var result = await _sut.UpdateProjectAsync(1, dto);

        result.Should().NotBeNull();
        result!.Name.Should().Be("Same Name");
    }

    // ── DeactivateProjectAsync ──

    [Fact]
    public async Task DeactivateProjectAsync_Success()
    {
        var project = CreateProject(1, "Active Project", isActive: true);
        _projectRepository.GetByIdAsync(1).Returns(project);

        var result = await _sut.DeactivateProjectAsync(1);

        result.Should().NotBeNull();
        result!.IsActive.Should().BeFalse();
        await _projectRepository.Received(1).UpdateAsync(Arg.Is<Project>(p => !p.IsActive));
    }

    [Fact]
    public async Task DeactivateProjectAsync_ReturnsNull_WhenNotFound()
    {
        _projectRepository.GetByIdAsync(99).Returns((Project?)null);

        var result = await _sut.DeactivateProjectAsync(99);

        result.Should().BeNull();
    }

    // ── ActivateProjectAsync ──

    [Fact]
    public async Task ActivateProjectAsync_Success()
    {
        var project = CreateProject(1, "Inactive Project", isActive: false);
        _projectRepository.GetByIdAsync(1).Returns(project);

        var result = await _sut.ActivateProjectAsync(1);

        result.Should().NotBeNull();
        result!.IsActive.Should().BeTrue();
        await _projectRepository.Received(1).UpdateAsync(Arg.Is<Project>(p => p.IsActive));
    }

    [Fact]
    public async Task ActivateProjectAsync_ReturnsNull_WhenNotFound()
    {
        _projectRepository.GetByIdAsync(99).Returns((Project?)null);

        var result = await _sut.ActivateProjectAsync(99);

        result.Should().BeNull();
    }
}
