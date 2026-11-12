using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MyCombo.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class US07_AddUserPreferredStyles : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "UserPreferredStyles",
                columns: table => new
                {
                    UserId = table.Column<int>(type: "int", nullable: false),
                    Style = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserPreferredStyles", x => new { x.UserId, x.Style });
                    table.ForeignKey(
                        name: "FK_UserPreferredStyles_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "UserPreferredStyles");
        }
    }
}
