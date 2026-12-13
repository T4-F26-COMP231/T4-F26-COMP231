// US17 TSK02 – Every pattern is one of the app's fixed patterns, the same as in the API's seed data.
const sampleItems = [
  {
    id: 1,
    userId: 1,
    title: "White Cotton T-Shirt",
    category: "Top",
    colour: "White",
    pattern: "Solid",
    fit: "Regular",
    style: "Everyday"
  },
  {
    id: 2,
    userId: 1,
    title: "Blue Denim Jeans",
    category: "Bottom",
    colour: "Blue",
    pattern: "Solid",
    fit: "Slim",
    style: "Everyday"
  },
  {
    id: 3,
    userId: 1,
    title: "Black Graphic Hoodie",
    category: "Top",
    colour: "Black",
    pattern: "Solid",
    fit: "Loose",
    style: "Everyday"
  },
  {
    id: 4,
    userId: 1,
    title: "Grey Sweatpants",
    category: "Bottom",
    colour: "Grey",
    pattern: "Solid",
    fit: "Loose",
    style: "Everyday"
  },
  {
    id: 5,
    userId: 1,
    title: "White Running Shoes",
    category: "Footwear",
    colour: "White",
    pattern: "Solid",
    fit: "Regular",
    style: "Everyday"
  },
  {
    id: 6,
    userId: 1,
    title: "Red Plaid Flannel Shirt",
    category: "Top",
    colour: "Red",
    pattern: "Plaid",
    fit: "Regular",
    style: "Everyday"
  },
  {
    id: 7,
    userId: 1,
    title: "Black Canvas Sneakers",
    category: "Footwear",
    colour: "Black",
    pattern: "Solid",
    fit: "Regular",
    style: "Everyday"
  },
  {
    id: 8,
    userId: 1,
    title: "Denim Jacket",
    category: "Top",
    colour: "Blue",
    pattern: "Solid",
    fit: "Loose",
    style: "Everyday"
  },
  {
    id: 9,
    userId: 1,
    title: "Navy Work Polo",
    category: "Top",
    colour: "Navy",
    pattern: "Solid",
    fit: "Regular",
    style: "Workwear"
  },
  {
    id: 10,
    userId: 1,
    title: "Black Cargo Pants",
    category: "Bottom",
    colour: "Black",
    pattern: "Solid",
    fit: "Loose",
    style: "Workwear"
  },
  {
    id: 11,
    userId: 1,
    title: "Steel-Toe Work Boots",
    category: "Footwear",
    colour: "Brown",
    pattern: "Solid",
    fit: "Regular",
    style: "Workwear"
  },
  {
    id: 12,
    userId: 1,
    title: "Grey Work Shirt",
    category: "Top",
    colour: "Grey",
    pattern: "Solid",
    fit: "Regular",
    style: "Workwear"
  },
  {
    id: 13,
    userId: 1,
    title: "Khaki Work Pants",
    category: "Bottom",
    colour: "Tan",
    pattern: "Solid",
    fit: "Regular",
    style: "Workwear"
  },
  {
     id: 14,
    userId: 1,
    title: "Black Utility Jacket",
    category: "Top",
    colour: "Black",
    pattern: "Solid",
    fit: "Loose",
    style: "Workwear"
  },
  {
    id: 15,
    userId: 1,
    title: "Black Leather Work Belt",
    category: "Accessory",
    colour: "Black",
    pattern: "Solid",
    fit: "Regular",
    style: "Workwear"
  },
  {
    id: 16,
    userId: 1,
    title: "Light Blue Dress Shirt",
    category: "Top",
    colour: "Light Blue",
    pattern: "Solid",
    fit: "Slim",
    style: "Business Casual"
  },
  {
    id: 17,
    userId: 1,
    title: "Charcoal Dress Pants",
    category: "Bottom",
    colour: "Charcoal",
    pattern: "Solid",
    fit: "Slim",
    style: "Business Casual"
  },
  {
    id: 18,
    userId: 1,
    title: "Brown Leather Loafers",
    category: "Footwear",
    colour: "Brown",
    pattern: "Solid",
    fit: "Regular",
    style: "Business Casual"
  },
  {
    id: 19,
    userId: 1,
    title: "Navy Striped Sweater",
    category: "Top",
    colour: "Navy",
    pattern: "Stripes",
    fit: "Regular",
    style: "Business Casual"
  },
  {
    id: 20,
    userId: 1,
    title: "Brown Leather Dress Belt",
    category: "Accessory",
    colour: "Brown",
    pattern: "Solid",
    fit: "Regular",
    style: "Business Casual"
  },
  {
    id: 21,
    userId: 1,
    title: "Green Cotton T-Shirt",
    category: "Top",
    colour: "Green",
    pattern: "Solid",
    fit: "Regular",
    style: "Everyday"
},
{
    id: 22,
    userId: 1,
    title: "Purple Casual Pants",
    category: "Bottom",
    colour: "Purple",
    pattern: "Solid",
    fit: "Regular",
    style: "Everyday"
},
{
    id: 23,
    userId: 1,
    title: "Yellow Polo Shirt",
    category: "Top",
    colour: "Yellow",
    pattern: "Solid",
    fit: "Regular",
    style: "Everyday"
},
{
    id: 24,
    userId: 1,
    title: "Orange Sneakers",
    category: "Footwear",
    colour: "Orange",
    pattern: "Solid",
    fit: "Regular",
    style: "Everyday"
},
{
    id: 25,
    userId: 1,
    title: "Pink Casual Shirt",
    category: "Top",
    colour: "Pink",
    pattern: "Solid",
    fit: "Regular",
    style: "Everyday"
},
{
    id: 26,
    userId: 1,
    title: "Olive Cargo Pants",
    category: "Bottom",
    colour: "Olive",
    pattern: "Solid",
    fit: "Loose",
    style: "Everyday"
},
{
    id: 27,
    userId: 1,
    title: "Burgundy Loafers",
    category: "Footwear",
    colour: "Burgundy",
    pattern: "Solid",
    fit: "Regular",
    style: "Business Casual"
},
{
    id: 28,
    userId: 1,
    title: "Multicolour Scarf",
    category: "Accessory",
    colour: "Multicolour",
    pattern: "Stripes",
    fit: "Regular",
    style: "Everyday"
},
{
    id: 29,
    userId: 1,
    title: "Beige Chino Pants",
    category: "Bottom",
    colour: "Beige",
    pattern: "Solid",
    fit: "Regular",
    style: "Business Casual"
},
{
    id: 30,
    userId: 1,
    title: "Red Baseball Cap",
    category: "Accessory",
    colour: "Red",
    pattern: "Solid",
    fit: "Regular",
    style: "Everyday"
}
];

export default sampleItems;