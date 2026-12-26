const express = require("express");
const db = require("../config/db");
const verifyToken = require("../middleware/authMiddleware");

const router = express.Router();

// =====================================
// CREATE BLOG POST
// =====================================
router.post("/", verifyToken, (req, res) => {

    const { title, category, image_url, content } = req.body;
    const userId = req.user.userId;

    if (!title || !category || !content) {
        return res.status(400).json({
            success: false,
            message: "Title, category and content are required"
        });
    }

    const query = `
        INSERT INTO posts (user_id, title, category, image_url, content)
        VALUES (?, ?, ?, ?, ?)
    `;

    db.query(
        query,
        [userId, title.trim(), category.trim(), image_url || null, content.trim()],
        (err, result) => {

            if (err) {
                return res.status(500).json({
                    success: false,
                    message: "Failed to create blog post"
                });
            }

            res.status(201).json({
                success: true,
                message: "Blog post created successfully!",
                postId: result.insertId
            });
        }
    );
});

// =====================================
// GET ALL BLOG POSTS
// =====================================
router.get("/", (req, res) => {

    const query = `
        SELECT
            posts.post_id,
            posts.title,
            posts.category,
            posts.image_url,
            posts.content,
            posts.created_at,
            users.user_id,
            users.name AS author_name
        FROM posts
        INNER JOIN users ON posts.user_id = users.user_id
        ORDER BY posts.created_at DESC
    `;

    db.query(query, (err, results) => {

        if (err) {
            return res.status(500).json({
                success: false,
                message: "Failed to fetch blog posts"
            });
        }

        res.json({
            success: true,
            count: results.length,
            posts: results
        });
    });
});

// =====================================
// GET SINGLE BLOG POST
// =====================================
router.get("/:id", (req, res) => {

    const postId = req.params.id;

    if (!Number.isInteger(Number(postId)) || Number(postId) <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid post ID"
        });
    }

    const query = `
        SELECT
            posts.*,
            users.name AS author_name
        FROM posts
        INNER JOIN users ON posts.user_id = users.user_id
        WHERE posts.post_id = ?
    `;

    db.query(query, [postId], (err, results) => {

        if (err) {
            return res.status(500).json({
                success: false,
                message: "Failed to fetch blog post"
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Blog post not found"
            });
        }

        res.json({
            success: true,
            post: results[0]
        });
    });
});

// =====================================
// UPDATE BLOG POST
// =====================================
router.put("/:id", verifyToken, (req, res) => {

    const postId = req.params.id;
    const userId = req.user.userId;
    const { title, category, image_url, content } = req.body;

    if (!Number.isInteger(Number(postId)) || Number(postId) <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid post ID"
        });
    }

    if (!title || !category || !content) {
        return res.status(400).json({
            success: false,
            message: "Title, category and content are required"
        });
    }

    const query = `
        UPDATE posts
        SET title = ?, category = ?, image_url = ?, content = ?
        WHERE post_id = ? AND user_id = ?
    `;

    db.query(
        query,
        [title.trim(), category.trim(), image_url || null, content.trim(), postId, userId],
        (err, result) => {

            if (err) {
                return res.status(500).json({
                    success: false,
                    message: "Failed to update blog post"
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Post not found or you are not authorized to edit it"
                });
            }

            res.json({
                success: true,
                message: "Blog post updated successfully!"
            });
        }
    );
});

// =====================================
// DELETE BLOG POST
// =====================================
router.delete("/:id", verifyToken, (req, res) => {

    const postId = req.params.id;
    const userId = req.user.userId;

    if (!Number.isInteger(Number(postId)) || Number(postId) <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid post ID"
        });
    }

    const query = `
        DELETE FROM posts
        WHERE post_id = ? AND user_id = ?
    `;

    db.query(query, [postId, userId], (err, result) => {

        if (err) {
            return res.status(500).json({
                success: false,
                message: "Failed to delete blog post"
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Post not found or you are not authorized to delete it"
            });
        }

        res.json({
            success: true,
            message: "Blog post deleted successfully!"
        });
    });
});

module.exports = router;