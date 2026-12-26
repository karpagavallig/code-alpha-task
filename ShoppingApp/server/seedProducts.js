
require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("./models/Product");

const sampleProducts = [
    {
        name: "Wireless Headphones",
        description: "Premium wireless headphones with clear sound and comfortable ear cushions.",
        price: 1999,
        category: "Electronics",
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600",
        stock: 25
    },
    {
        name: "Smart Watch",
        description: "Modern smartwatch with fitness tracking and notification support.",
        price: 2499,
        category: "Electronics",
        image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600",
        stock: 18
    },
    {
        name: "Running Shoes",
        description: "Lightweight and comfortable sports shoes for everyday use.",
        price: 1799,
        category: "Fashion",
        image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600",
        stock: 30
    },
    {
        name: "Ladies Handbag",
        description: "Elegant handbag with spacious compartments for daily use.",
        price: 1499,
        category: "Fashion",
        image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600",
        stock: 15
    },
    {
        name: "Digital Camera",
        description: "High-quality digital camera for photography enthusiasts.",
        price: 15999,
        category: "Electronics",
        image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600",
        stock: 10
    },
    {
        name: "Sunglasses",
        description: "Stylish sunglasses with UV protection.",
        price: 899,
        category: "Accessories",
        image: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=600",
        stock: 40
    }
];

const seedProducts = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        await Product.deleteMany({});

        await Product.insertMany(sampleProducts);

        console.log("6 Sample Products Added Successfully!");

    } catch (error) {
        console.error("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

seedProducts();
