using System.ComponentModel.DataAnnotations;

namespace API.DTOS;

public class MemberUpdateDto
{
    [StringLength(1000)]
    public string Introduction { get; set; }

    [StringLength(1000)]
    public string LookingFor { get; set; }

    [StringLength(500)]
    public string Interests { get; set; }

    [StringLength(80)]
    public string City { get; set; }

    [StringLength(80)]
    public string Country { get; set; }
}
