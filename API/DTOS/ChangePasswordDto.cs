using System.ComponentModel.DataAnnotations;

namespace API.DTOS;

public class ChangePasswordDto
{
    [Required]
    public string CurrentPassword { get; set; }

    [Required]
    [StringLength(128, MinimumLength = 8)]
    public string NewPassword { get; set; }
}
