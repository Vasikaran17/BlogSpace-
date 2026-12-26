const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./config/db");

// Routes
const authRoutes = require("./routes/authRoutes");
const postRoutes = require("./routes/postRoutes");
const commentRoutes = require("./routes/commentRoutes");
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// =====================================
// HOME ROUTE
// =====================================
app.get("/", (req, res) => {
    res.send("BlogSpace Backend is Running Successfully!");
});

// =====================================
// TEST API
// =====================================
app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "BlogSpace API is Working!"
    });
});

// =====================================
// DATABASE TEST API
// =====================================
app.get("/api/db-test", (req, res) => {

    db.query("SELECT 1 AS database_status", (err, result) => {

        if (err) {
            return res.status(500).json({
                success: false,
                message: "Database Connection Failed"
            });
        }

        res.json({
            success: true,
            message: "BlogSpace Database Connected Successfully!",
            result: result
        });
    });
});

// =====================================
// AUTHENTICATION ROUTES
// =====================================
app.use("/api/auth", authRoutes);

// =====================================
// BLOG POSTS ROUTES
// =====================================
app.use("/api/posts", postRoutes);
// =====================================
// BLOG COMMENTS ROUTES
// =====================================
app.use("/api/comments", commentRoutes);
// =====================================
// SERVER
// =====================================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`BlogSpace Server Running on Port ${PORT}`);
    console.log("BlogSpace APIs Ready!");
});