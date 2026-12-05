using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MyCombo.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class SeedAlexSampleWardrobe : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                -- A fixed timestamp lets Down remove only rows inserted by this migration.
                DECLARE @SeededAt datetime2(7) = '2026-12-05T04:08:47.0000000';

                IF NOT EXISTS (SELECT 1 FROM Users WHERE Email = N'alex@example.com')
                BEGIN
                    INSERT INTO Users (DisplayName, Email, Role, CreatedAt)
                    VALUES (N'Alex Morgan', N'alex@example.com', N'User', @SeededAt);
                END;

                DECLARE @UserId int =
                    (SELECT TOP (1) Id FROM Users WHERE Email = N'alex@example.com' ORDER BY Id);

                IF @UserId IS NULL
                    THROW 50000, 'Could not find or create the Alex sample user.', 1;

                DECLARE @SampleItems TABLE
                (
                    Name nvarchar(100) NOT NULL,
                    Category nvarchar(20) NOT NULL,
                    Colour nvarchar(30) NULL,
                    Pattern nvarchar(30) NULL,
                    Fit nvarchar(20) NULL,
                    Formality nvarchar(20) NULL,
                    Style nvarchar(20) NULL,
                    IsWaterproof bit NOT NULL
                );

                INSERT INTO @SampleItems
                    (Name, Category, Colour, Pattern, Fit, Formality, Style, IsWaterproof)
                VALUES
                    (N'White oxford shirt', N'Top', N'White', N'Solid', N'Regular', N'BusinessCasual', N'SmartCasual', 1),
                    (N'Grey crew-neck tee', N'Top', N'Grey', N'Solid', N'Regular', N'Casual', N'Minimal', 0),
                    (N'Navy chinos', N'Bottom', N'Navy', N'Solid', N'Regular', N'BusinessCasual', N'SmartCasual', 1),
                    (N'Dark jeans', N'Bottom', N'Black', N'Solid', N'Regular', N'Casual', N'Minimal', 0),
                    (N'Brown loafers', N'Footwear', N'Brown', N'Solid', N'Regular', N'BusinessCasual', N'SmartCasual', 0),
                    (N'White sneakers', N'Footwear', N'White', N'Solid', N'Regular', N'Casual', N'Minimal', 1),
                    (N'Brown leather belt', N'Accessory', N'Brown', N'Solid', N'Regular', N'Casual', N'Classic', 0),
                    (N'Waterproof watch', N'Accessory', N'Silver', N'Solid', N'Regular', N'Casual', N'Classic', 1),
                    (N'White Cotton T-Shirt', N'Top', N'White', N'Solid', N'Regular', N'Casual', NULL, 0),
                    (N'Blue Denim Jeans', N'Bottom', N'Blue', N'Solid', N'Slim', N'Casual', NULL, 0),
                    (N'Black Graphic Hoodie', N'Top', N'Black', N'Graphic', N'Loose', N'Casual', NULL, 0),
                    (N'Grey Sweatpants', N'Bottom', N'Grey', N'Solid', N'Loose', N'Casual', NULL, 0),
                    (N'White Running Shoes', N'Footwear', N'White', N'Solid', N'Regular', N'Casual', NULL, 0),
                    (N'Red Plaid Flannel Shirt', N'Top', N'Red', N'Plaid', N'Regular', N'Casual', NULL, 0),
                    (N'Black Canvas Sneakers', N'Footwear', N'Black', N'Solid', N'Regular', N'Casual', NULL, 0),
                    (N'Denim Jacket', N'Top', N'Blue', N'Solid', N'Loose', N'Casual', NULL, 0),
                    (N'Navy Work Polo', N'Top', N'Navy', N'Solid', N'Regular', N'Casual', NULL, 0),
                    (N'Black Cargo Pants', N'Bottom', N'Black', N'Solid', N'Loose', N'Casual', NULL, 0),
                    (N'Steel-Toe Work Boots', N'Footwear', N'Brown', N'Leather', N'Regular', N'Casual', NULL, 0),
                    (N'Grey Work Shirt', N'Top', N'Grey', N'Solid', N'Regular', N'Casual', NULL, 0),
                    (N'Khaki Work Pants', N'Bottom', N'Tan', N'Solid', N'Regular', N'Casual', NULL, 0),
                    (N'Black Utility Jacket', N'Top', N'Black', N'Solid', N'Loose', N'Casual', NULL, 0),
                    (N'Black Leather Work Belt', N'Accessory', N'Black', N'Leather', N'Regular', N'Casual', NULL, 0),
                    (N'Light Blue Dress Shirt', N'Top', N'Light Blue', N'Solid', N'Slim', N'Casual', NULL, 0),
                    (N'Charcoal Dress Pants', N'Bottom', N'Charcoal', N'Solid', N'Slim', N'Casual', NULL, 0),
                    (N'Brown Leather Loafers', N'Footwear', N'Brown', N'Leather', N'Regular', N'Casual', NULL, 0),
                    (N'Navy Striped Sweater', N'Top', N'Navy', N'Stripes', N'Regular', N'Casual', NULL, 0),
                    (N'Brown Leather Dress Belt', N'Accessory', N'Brown', N'Leather', N'Regular', N'Casual', NULL, 0),
                    (N'Green Cotton T-Shirt', N'Top', N'Green', N'Solid', N'Regular', N'Casual', NULL, 0),
                    (N'Purple Casual Pants', N'Bottom', N'Purple', N'Solid', N'Regular', N'Casual', NULL, 0),
                    (N'Yellow Polo Shirt', N'Top', N'Yellow', N'Solid', N'Regular', N'Casual', NULL, 0),
                    (N'Orange Sneakers', N'Footwear', N'Orange', N'Solid', N'Regular', N'Casual', NULL, 0),
                    (N'Pink Casual Shirt', N'Top', N'Pink', N'Solid', N'Regular', N'Casual', NULL, 0),
                    (N'Olive Cargo Pants', N'Bottom', N'Olive', N'Solid', N'Loose', N'Casual', NULL, 0),
                    (N'Burgundy Loafers', N'Footwear', N'Burgundy', N'Solid', N'Regular', N'Casual', NULL, 0),
                    (N'Multicolour Scarf', N'Accessory', N'Multicolour', N'Stripes', N'Regular', N'Casual', NULL, 0),
                    (N'Beige Chino Pants', N'Bottom', N'Beige', N'Solid', N'Regular', N'Casual', NULL, 0),
                    (N'Red Baseball Cap', N'Accessory', N'Red', N'Solid', N'Regular', N'Casual', NULL, 0);

                INSERT INTO ClothingItems
                    (UserId, Name, PhotoUrl, Category, Colour, Pattern, Fit, Formality, Style, IsWaterproof, CreatedAt)
                SELECT
                    @UserId, sample.Name, NULL, sample.Category, sample.Colour, sample.Pattern,
                    sample.Fit, sample.Formality, sample.Style, sample.IsWaterproof, @SeededAt
                FROM @SampleItems AS sample
                WHERE NOT EXISTS
                (
                    SELECT 1
                    FROM ClothingItems AS existing
                    WHERE existing.UserId = @UserId AND existing.Name = sample.Name
                );
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                DECLARE @SeededAt datetime2(7) = '2026-12-05T04:08:47.0000000';
                DECLARE @UserId int =
                    (SELECT TOP (1) Id FROM Users WHERE Email = N'alex@example.com' ORDER BY Id);

                IF @UserId IS NOT NULL
                BEGIN
                    DELETE FROM ClothingItems
                    WHERE UserId = @UserId
                        AND CreatedAt = @SeededAt
                        AND Name IN
                        (
                            N'White oxford shirt', N'Grey crew-neck tee', N'Navy chinos', N'Dark jeans',
                            N'Brown loafers', N'White sneakers', N'Brown leather belt', N'Waterproof watch',
                            N'White Cotton T-Shirt', N'Blue Denim Jeans', N'Black Graphic Hoodie',
                            N'Grey Sweatpants', N'White Running Shoes', N'Red Plaid Flannel Shirt',
                            N'Black Canvas Sneakers', N'Denim Jacket', N'Navy Work Polo', N'Black Cargo Pants',
                            N'Steel-Toe Work Boots', N'Grey Work Shirt', N'Khaki Work Pants',
                            N'Black Utility Jacket', N'Black Leather Work Belt', N'Light Blue Dress Shirt',
                            N'Charcoal Dress Pants', N'Brown Leather Loafers', N'Navy Striped Sweater',
                            N'Brown Leather Dress Belt', N'Green Cotton T-Shirt', N'Purple Casual Pants',
                            N'Yellow Polo Shirt', N'Orange Sneakers', N'Pink Casual Shirt',
                            N'Olive Cargo Pants', N'Burgundy Loafers', N'Multicolour Scarf',
                            N'Beige Chino Pants', N'Red Baseball Cap'
                        );
                END;
                """);
        }
    }
}
