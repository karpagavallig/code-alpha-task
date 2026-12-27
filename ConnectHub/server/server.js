
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Database
const connectDB = require("./config/db");

// Routes
const authRoutes = require("./routes/authRoutes");
const postRoutes = require("./routes/postRoutes");
const followRoutes = require("./routes/followRoutes");

const app = express();

// Diagnostic logs
console.log("RUNNING SERVER FILE:", __filename);
console.log("AUTH ROUTE MODULE:", require.resolve("./routes/authRoutes"));
console.log("POST ROUTE MODULE:", require.resolve("./routes/postRoutes"));
console.log("FOLLOW ROUTE MODULE:", require.resolve("./routes/followRoutes"));

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Authentication API
app.use("/api/auth", authRoutes);

// Posts API
app.use("/api/posts", postRoutes);

// Follow / Unfollow API
app.use("/api/follow", followRoutes);

// Home API
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to ConnectHub Social Media Platform API!",
        database: "Connected"
    });
});

// Health Check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "ConnectHub server is running",
        routes: [
            "/api/auth",
            "/api/posts",
            "/api/follow"
        ]
    });
});

// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: `API route not found: ${req.method} ${req.originalUrl}`
    });
});

// Error Handler
app.use((err, req, res, next) => {
    console.error("Server Error:", err.message);

    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});

const PORT = process.env.PORT || 5000;

// Start Server
const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log("--------------------------------");
            console.log("ConnectHub server running");
            console.log(`Port: ${PORT}`);
            console.log("MongoDB: Connected");
            console.log("Posts API: /api/posts");
            console.log("Follow API: /api/follow");
            console.log("--------------------------------");
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
