const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const db = require("../config/db");
const verifyToken = require("../middleware/authMiddleware");
const router = express.Router();

// =====================================
// USER REGISTRATION
// =====================================
router.post("/register", (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({
            success: false,
            message: "All fields are required"
        });
    }

    if (password.length < 8) {
        return res.status(400).json({
            success: false,
            message: "Password must contain at least 8 characters"
        });
    }

    const checkEmail = "SELECT user_id FROM users WHERE email = ?";

    db.query(checkEmail, [email.trim().toLowerCase()], (err, results) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        if (results.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        bcrypt.hash(password, 10, (hashErr, hashedPassword) => {
            if (hashErr) {
                return res.status(500).json({
                    success: false,
                    message: "Password processing failed"
                });
            }

            const insertQuery = `
                INSERT INTO users (name, email, password)
                VALUES (?, ?, ?)
            `;

            db.query(
                insertQuery,
                [name.trim(), email.trim().toLowerCase(), hashedPassword],
                (insertErr, result) => {
                    if (insertErr) {
                        return res.status(500).json({
                            success: false,
                            message: "Registration failed"
                        });
                    }

                    res.status(201).json({
                        success: true,
                        message: "User registered successfully!",
                        userId: result.insertId
                    });
                }
            );
        });
    });
});

// =====================================
// USER LOGIN
// =====================================
router.post("/login", (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: "Email and password are required"
        });
    }

    const query = "SELECT * FROM users WHERE email = ?";

    db.query(query, [email.trim().toLowerCase()], (err, results) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        if (results.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const user = results[0];

        bcrypt.compare(password, user.password, (compareErr, isMatch) => {
            if (compareErr || !isMatch) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid email or password"
                });
            }

            const token = jwt.sign(
                {
                    userId: user.user_id,
                    email: user.email
                },
                process.env.JWT_SECRET,
                { expiresIn: "1d" }
            );

            res.json({
                success: true,
                message: "Login successful!",
                token: token,
                user: {
                    userId: user.user_id,
                    name: user.name,
                    email: user.email
                }
            });
        });
    });
});
// =====================================
// PROTECTED USER PROFILE
// =====================================
router.get("/profile", verifyToken, (req, res) => {

    const userId = req.user.userId;

    const query = `
        SELECT user_id, name, email, created_at
        FROM users
        WHERE user_id = ?
    `;

    db.query(query, [userId], (err, results) => {

        if (err) {
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.json({
            success: true,
            message: "Profile fetched successfully!",
            user: results[0]
        });

    });
});
module.exports = router;