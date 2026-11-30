using System;
using System.Collections.Generic;
using System.Text;

namespace Application.DTOs
{
    public class ContactDTO
    {
        public int Id { get; set; }
        public string NomPrenom { get; set; }
        public string Email { get; set; }
        public string Telephone { get; set; }
        public string Localization { get; set; }
    }
    public class UpdateContactDTO : CreateContactDTO
    {
    }

    public class CreateContactDTO
    {
        public string NomPrenom { get; set; }
        public string Email { get; set; }
        public string Telephone { get; set; }
        public string Localization { get; set; }
    }
}
