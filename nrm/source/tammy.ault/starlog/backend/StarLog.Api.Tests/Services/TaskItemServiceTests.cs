using FluentAssertions;
using NSubstitute;
using StarLog.Api.DTOs.Tasks;
using StarLog.Api.Models;
using StarLog.Api.Models.Enums;
using StarLog.Api.Repositories;
using StarLog.Api.Services;
using Xunit;

namespace StarLog.Api.Tests.Services;

public class TaskItemServiceTests
{
    private readonly ITaskItemRepository _taskItemRepository;
    private readonly IProjectRepository _projectRepository;
    private readonly TaskItemService _sut;

    public TaskItemServiceTests()
    {
        _taskItemRepository = Substitute.For<ITaskItemRepository>();
        _projectRepository = Substitute.For<IProjectRepository>();
        _sut = new TaskItemService(_taskItemRepository, _projectRepository);
    }

    private static TaskItem CreateTaskItem(int id, string name, TaskCategory category, int? projectId = null)
    {
        return new TaskItem
        {
            Id = id,
            Name = name,
            Category = category,
            ProjectId = projectId,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
    }

    private static Project CreateProject(int id, string name)
    {
        return new Project
        {
            Id = id,
            Name = name,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
    }

    // ── GetTasksAsync ──

    [Fact]
    public async Task GetTasksAsync_FilterByCategory()
    {
        var tasks = new List<TaskItem>
        {
            CreateTaskItem(1, "PTO Task 1", TaskCategory.PTO),
            CreateTaskItem(2, "PTO Task 2", TaskCategory.PTO)
        };
        _taskItemRepository.GetByCategoryAsync(TaskCategory.PTO, false).Returns(tasks);

        var result = await _sut.GetTasksAsync(TaskCategory.PTO, null, false);

        result.Should().HaveCount(2);
        result.Should().AllSatisfy(t => t.Category.Should().Be("PTO"));
    }

    [Fact]
    public async Task GetTasksAsync_FilterByProjectId()
    {
        var tasks = new List<TaskItem>
        {
            CreateTaskItem(1, "Dev Task", TaskCategory.Project, projectId: 5)
        };
        _taskItemRepository.GetByProjectIdAsync(5, false).Returns(tasks);

        var result = await _sut.GetTasksAsync(null, 5, false);

        result.Should().HaveCount(1);
        result[0].ProjectId.Should().Be(5);
    }

    [Fact]
    public async Task GetTasksAsync_ProjectIdTakesPrecedenceOverCategory()
    {
        var tasks = new List<TaskItem>
        {
            CreateTaskItem(1, "Dev Task", TaskCategory.Project, projectId: 5)
        };
        _taskItemRepository.GetByProjectIdAsync(5, false).Returns(tasks);

        var result = await _sut.GetTasksAsync(TaskCategory.PTO, 5, false);

        result.Should().HaveCount(1);
        await _taskItemRepository.Received(1).GetByProjectIdAsync(5, false);
        await _taskItemRepository.DidNotReceive().GetByCategoryAsync(Arg.Any<TaskCategory>(), Arg.Any<bool>());
    }

    [Fact]
    public async Task GetTasksAsync_NoFilters_ReturnsAll()
    {
        var tasks = new List<TaskItem>
        {
            CreateTaskItem(1, "Task A", TaskCategory.PTO),
            CreateTaskItem(2, "Task B", TaskCategory.Project, projectId: 1),
            CreateTaskItem(3, "Task C", TaskCategory.INC)
        };
        _taskItemRepository.GetAllAsync(false).Returns(tasks);

        var result = await _sut.GetTasksAsync(null, null, false);

        result.Should().HaveCount(3);
    }

    [Fact]
    public async Task GetTasksAsync_IncludeInactive()
    {
        var tasks = new List<TaskItem>
        {
            CreateTaskItem(1, "Active", TaskCategory.PTO),
            CreateTaskItem(2, "Inactive", TaskCategory.PTO)
        };
        tasks[1].IsActive = false;
        _taskItemRepository.GetAllAsync(true).Returns(tasks);

        var result = await _sut.GetTasksAsync(null, null, true);

        result.Should().HaveCount(2);
        await _taskItemRepository.Received(1).GetAllAsync(true);
    }

    // ── CreateTaskAsync ──

    [Fact]
    public async Task CreateTaskAsync_ProjectTask_Success()
    {
        var project = CreateProject(1, "Test Project");
        _projectRepository.GetByIdAsync(1).Returns(project);
        _taskItemRepository.GetByNameAndCategoryAsync("Dev Work", TaskCategory.Project, 1).Returns((TaskItem?)null);
        var dto = new CreateTaskItemDto { Name = "Dev Work", Category = "Project", ProjectId = 1 };

        var result = await _sut.CreateTaskAsync(dto);

        result.Should().NotBeNull();
        result.Name.Should().Be("Dev Work");
        result.Category.Should().Be("Project");
        result.ProjectId.Should().Be(1);
        await _taskItemRepository.Received(1).AddAsync(Arg.Is<TaskItem>(t =>
            t.Name == "Dev Work" && t.Category == TaskCategory.Project && t.ProjectId == 1));
    }

    [Fact]
    public async Task CreateTaskAsync_NonProjectTask_Success()
    {
        _taskItemRepository.GetByNameAndCategoryAsync("Vacation", TaskCategory.PTO, null).Returns((TaskItem?)null);
        var dto = new CreateTaskItemDto { Name = "Vacation", Category = "PTO", ProjectId = null };

        var result = await _sut.CreateTaskAsync(dto);

        result.Should().NotBeNull();
        result.Name.Should().Be("Vacation");
        result.Category.Should().Be("PTO");
        result.ProjectId.Should().BeNull();
    }

    [Fact]
    public async Task CreateTaskAsync_ThrowsOnDuplicateName()
    {
        var existing = CreateTaskItem(1, "Existing Task", TaskCategory.PTO);
        _taskItemRepository.GetByNameAndCategoryAsync("Existing Task", TaskCategory.PTO, null).Returns(existing);
        var dto = new CreateTaskItemDto { Name = "Existing Task", Category = "PTO" };

        var act = () => _sut.CreateTaskAsync(dto);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*'Existing Task'*already exists*");
    }

    [Fact]
    public async Task CreateTaskAsync_ProjectTask_ThrowsWhenProjectNotFound()
    {
        _projectRepository.GetByIdAsync(99).Returns((Project?)null);
        var dto = new CreateTaskItemDto { Name = "Task", Category = "Project", ProjectId = 99 };

        var act = () => _sut.CreateTaskAsync(dto);

        await act.Should().ThrowAsync<KeyNotFoundException>()
            .WithMessage("*Project*99*not found*");
    }

    // ── UpdateTaskAsync ──

    [Fact]
    public async Task UpdateTaskAsync_Success()
    {
        var task = CreateTaskItem(1, "Old Name", TaskCategory.PTO);
        _taskItemRepository.GetByIdAsync(1).Returns(task);
        _taskItemRepository.GetByNameAndCategoryAsync("New Name", TaskCategory.INC, null).Returns((TaskItem?)null);
        var dto = new UpdateTaskItemDto { Name = "New Name", Category = "INC" };

        var result = await _sut.UpdateTaskAsync(1, dto);

        result.Should().NotBeNull();
        result!.Name.Should().Be("New Name");
        result.Category.Should().Be("INC");
        await _taskItemRepository.Received(1).UpdateAsync(Arg.Is<TaskItem>(t =>
            t.Name == "New Name" && t.Category == TaskCategory.INC));
    }

    [Fact]
    public async Task UpdateTaskAsync_ReturnsNull_WhenNotFound()
    {
        _taskItemRepository.GetByIdAsync(99).Returns((TaskItem?)null);
        var dto = new UpdateTaskItemDto { Name = "Whatever", Category = "PTO" };

        var result = await _sut.UpdateTaskAsync(99, dto);

        result.Should().BeNull();
    }

    [Fact]
    public async Task UpdateTaskAsync_ThrowsOnDuplicateName()
    {
        var task = CreateTaskItem(1, "Task A", TaskCategory.PTO);
        var otherTask = CreateTaskItem(2, "Taken Name", TaskCategory.PTO);
        _taskItemRepository.GetByIdAsync(1).Returns(task);
        _taskItemRepository.GetByNameAndCategoryAsync("Taken Name", TaskCategory.PTO, null).Returns(otherTask);
        var dto = new UpdateTaskItemDto { Name = "Taken Name", Category = "PTO" };

        var act = () => _sut.UpdateTaskAsync(1, dto);

        await act.Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*'Taken Name'*already exists*");
    }

    [Fact]
    public async Task UpdateTaskAsync_ProjectTask_ThrowsWhenProjectNotFound()
    {
        var task = CreateTaskItem(1, "Task", TaskCategory.PTO);
        _taskItemRepository.GetByIdAsync(1).Returns(task);
        _projectRepository.GetByIdAsync(99).Returns((Project?)null);
        var dto = new UpdateTaskItemDto { Name = "Task", Category = "Project", ProjectId = 99 };

        var act = () => _sut.UpdateTaskAsync(1, dto);

        await act.Should().ThrowAsync<KeyNotFoundException>()
            .WithMessage("*Project*99*not found*");
    }

    [Fact]
    public async Task UpdateTaskAsync_AllowsSameNameForSameTask()
    {
        var task = CreateTaskItem(1, "Same Name", TaskCategory.PTO);
        _taskItemRepository.GetByIdAsync(1).Returns(task);
        _taskItemRepository.GetByNameAndCategoryAsync("Same Name", TaskCategory.PTO, null).Returns(task);
        var dto = new UpdateTaskItemDto { Name = "Same Name", Category = "PTO" };

        var result = await _sut.UpdateTaskAsync(1, dto);

        result.Should().NotBeNull();
        result!.Name.Should().Be("Same Name");
    }

    // ── ToggleTaskStatusAsync ──

    [Fact]
    public async Task ToggleTaskStatusAsync_Deactivate()
    {
        var task = CreateTaskItem(1, "Task", TaskCategory.PTO);
        _taskItemRepository.GetByIdAsync(1).Returns(task);

        var result = await _sut.ToggleTaskStatusAsync(1, false);

        result.Should().NotBeNull();
        result!.IsActive.Should().BeFalse();
        await _taskItemRepository.Received(1).UpdateAsync(Arg.Is<TaskItem>(t => !t.IsActive));
    }

    [Fact]
    public async Task ToggleTaskStatusAsync_Activate()
    {
        var task = CreateTaskItem(1, "Task", TaskCategory.PTO);
        task.IsActive = false;
        _taskItemRepository.GetByIdAsync(1).Returns(task);

        var result = await _sut.ToggleTaskStatusAsync(1, true);

        result.Should().NotBeNull();
        result!.IsActive.Should().BeTrue();
    }

    [Fact]
    public async Task ToggleTaskStatusAsync_ReturnsNull_WhenNotFound()
    {
        _taskItemRepository.GetByIdAsync(99).Returns((TaskItem?)null);

        var result = await _sut.ToggleTaskStatusAsync(99, true);

        result.Should().BeNull();
    }
}
