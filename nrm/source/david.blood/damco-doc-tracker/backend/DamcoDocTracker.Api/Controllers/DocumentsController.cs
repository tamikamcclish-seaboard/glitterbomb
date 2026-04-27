using System.Security.Claims;
using DamcoDocTracker.Api.Dtos;
using DamcoDocTracker.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DamcoDocTracker.Api.Controllers;

[ApiController]
[Route("api/documents")]
[Authorize]
public class DocumentsController : ControllerBase
{
    private readonly IDocumentService _documentService;
    private readonly IAuthorizationProvider _authProvider;

    public DocumentsController(IDocumentService documentService, IAuthorizationProvider authProvider)
    {
        _documentService = documentService;
        _authProvider = authProvider;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? status,
        [FromQuery] string? type,
        [FromQuery] string? sort,
        [FromQuery] string? order)
    {
        var docs = await _documentService.GetAllAsync(status, type, sort, order);
        return Ok(docs);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var doc = await _documentService.GetByIdAsync(id);
        if (doc is null) return NotFound(new { error = "Document not found." });
        return Ok(doc);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateDocumentDto dto)
    {
        var email = GetUserEmail();
        if (!_authProvider.IsAuthorized(email, "create"))
            return Forbid();

        try
        {
            var doc = await _documentService.CreateAsync(dto, email, GetUserName());
            return CreatedAtAction(nameof(GetById), new { id = doc.Id }, doc);
        }
        catch (ValidationException ex)
        {
            return BadRequest(new { error = "Validation failed", details = new[] { ex.Message } });
        }
    }

    [HttpPut("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateStatusDto dto)
    {
        var email = GetUserEmail();
        if (!_authProvider.IsAuthorized(email, "update-status"))
            return Forbid();

        try
        {
            var doc = await _documentService.UpdateStatusAsync(id, dto, email, GetUserName());
            if (doc is null) return NotFound(new { error = "Document not found." });
            return Ok(doc);
        }
        catch (InvalidStatusTransitionException ex)
        {
            return Conflict(new { error = ex.Message });
        }
    }

    private string GetUserEmail() =>
        User.FindFirstValue(ClaimTypes.Email)
        ?? User.FindFirstValue("preferred_username")
        ?? "";

    private string GetUserName() =>
        User.FindFirstValue(ClaimTypes.Name)
        ?? User.FindFirstValue("name")
        ?? GetUserEmail();
}
