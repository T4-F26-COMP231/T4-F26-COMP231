using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MyCombo.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class US07_AddItemStyle : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Style",
                table: "ClothingItems",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Style",
                table: "ClothingItems");
        }
    }
}
