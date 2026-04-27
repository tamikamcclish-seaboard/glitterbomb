using System.ComponentModel.DataAnnotations;

namespace GuymonVisitorApi.Models;

public class VisitorCreateRequest
{
    [Required, MaxLength(100)] public string FirstName { get; set; } = "";
    [Required, MaxLength(100)] public string LastName { get; set; } = "";
    [Required, MaxLength(200)] public string Company { get; set; } = "";
    [Required] public int PurposeId { get; set; }
    [Required] public int HostContactId { get; set; }
}
