using System;
using System.Collections.Generic;
using System.Text;
using Domain.Entity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Persistence.Configurations
{
    public class ContactConfiguration : IEntityTypeConfiguration<Contact>
    {
        public void Configure(EntityTypeBuilder<Contact> builder)
        {
            //builder.ToTable("Contacts");

            builder.HasKey(c => c.Id);

            builder.Property(c => c.NomPrenom)
                .IsRequired()
                .HasMaxLength(160);

            builder.Property(c => c.Telephone)
                .IsRequired()
                .HasMaxLength(20);

            builder.Property(c => c.Email)
                .IsRequired()
                .HasMaxLength(80);

            // Unicité uniquement parmi les contacts actifs : un contact supprimé (suppression logique)
            // ne doit pas bloquer la recréation d'un contact avec le même email / téléphone.
            builder.HasIndex(c => c.Email).IsUnique().HasFilter("\"IsDeleted\" = false");
            builder.HasIndex(c => c.Telephone).IsUnique().HasFilter("\"IsDeleted\" = false");
        }
    }
}
