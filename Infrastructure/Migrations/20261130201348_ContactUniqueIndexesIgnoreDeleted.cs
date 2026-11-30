using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class ContactUniqueIndexesIgnoreDeleted : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Contacts_Email",
                table: "Contacts");

            migrationBuilder.DropIndex(
                name: "IX_Contacts_Telephone",
                table: "Contacts");

            migrationBuilder.CreateIndex(
                name: "IX_Contacts_Email",
                table: "Contacts",
                column: "Email",
                unique: true,
                filter: "\"IsDeleted\" = false");

            migrationBuilder.CreateIndex(
                name: "IX_Contacts_Telephone",
                table: "Contacts",
                column: "Telephone",
                unique: true,
                filter: "\"IsDeleted\" = false");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Contacts_Email",
                table: "Contacts");

            migrationBuilder.DropIndex(
                name: "IX_Contacts_Telephone",
                table: "Contacts");

            // Les index redeviennent uniques sur TOUTES les lignes : on retire d'abord les contacts
            // supprimés (IsDeleted) qui partagent un email ou un téléphone avec un contact actif
            // ou avec une ligne plus récente. Les contacts actifs ne sont jamais touchés.
            migrationBuilder.Sql("""
                DELETE FROM "Contacts" AS c
                WHERE c."IsDeleted" = true
                  AND EXISTS (
                      SELECT 1 FROM "Contacts" AS o
                      WHERE o."Id" <> c."Id"
                        AND (o."Email" = c."Email" OR o."Telephone" = c."Telephone")
                        AND (o."IsDeleted" = false OR o."Id" > c."Id")
                  );
                """);

            migrationBuilder.CreateIndex(
                name: "IX_Contacts_Email",
                table: "Contacts",
                column: "Email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Contacts_Telephone",
                table: "Contacts",
                column: "Telephone",
                unique: true);
        }
    }
}
