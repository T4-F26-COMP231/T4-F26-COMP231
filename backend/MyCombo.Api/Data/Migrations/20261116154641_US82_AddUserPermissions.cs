using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MyCombo.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class US82_AddUserPermissions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "UserPermissions",
                columns: table => new
                {
                    UserId = table.Column<int>(type: "int", nullable: false),
                    Permission = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserPermissions", x => new { x.UserId, x.Permission });
                    table.ForeignKey(
                        name: "FK_UserPermissions_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            // Existing staff accounts keep their access: give them every permission their role can hold.
            migrationBuilder.Sql("""
                INSERT INTO UserPermissions (UserId, Permission)
                SELECT u.Id, p.Permission
                FROM Users u
                JOIN (VALUES
                    ('Support', 'ViewTickets'),
                    ('Support', 'ReplyToTickets'),
                    ('Admin', 'ViewUsers'),
                    ('Admin', 'ManageAccounts'),
                    ('Admin', 'EditPermissions')
                ) AS p(Role, Permission) ON p.Role = u.Role;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "UserPermissions");
        }
    }
}
