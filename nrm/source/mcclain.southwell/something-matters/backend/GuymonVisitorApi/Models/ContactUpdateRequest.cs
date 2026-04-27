using System.ComponentModel.DataAnnotations;

namespace GuymonVisitorApi.Models;

public class ContactUpdateRequest
{
    [Required, MaxLength(200)] public string FullName { get; set; } = "";
    [Required, MaxLength(254), EmailAddress] public string Email { get; set; } = "";
    [Required, MaxLength(20)] public string Phone { get; set; } = "";
    [MaxLength(100)] public string? Department { get; set; }
}
