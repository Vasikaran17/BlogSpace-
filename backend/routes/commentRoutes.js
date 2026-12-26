const express = require("express");
const db = require("../config/db");
const verifyToken = require("../middleware/authMiddleware");

const router = express.Router();

// =====================================
// ADD COMMENT
// POST /api/comments/:postId
// =====================================
router.post("/:postId", verifyToken, (req, res) => {
    const postId = Number(req.params.postId);
    const { comment_text } = req.body;

    if (!Number.isInteger(postId) || postId <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid post ID."
        });
    }

    if (!comment_text || !comment_text.trim()) {
        return res.status(400).json({
            success: false,
            message: "Comment cannot be empty."
        });
    }

    db.query(
        "SELECT post_id FROM posts WHERE post_id = ?",
        [postId],
        (err, posts) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: "Database error."
                });
            }

            if (posts.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Blog post not found."
                });
            }

            const sql = `
                INSERT INTO comments (post_id, user_id, comment_text)
                VALUES (?, ?, ?)
            `;

            db.query(
                sql,
                [postId, req.user.userId, comment_text.trim()],
                (err, result) => {
                    if (err) {
                        return res.status(500).json({
                            success: false,
                            message: "Failed to add comment."
                        });
                    }

                    res.status(201).json({
                        success: true,
                        message: "Comment added successfully!",
                        commentId: result.insertId
                    });
                }
            );
        }
    );
});

// =====================================
// GET COMMENTS FOR A POST
// GET /api/comments/:postId
// =====================================
router.get("/:postId", (req, res) => {
    const postId = Number(req.params.postId);

    if (!Number.isInteger(postId) || postId <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid post ID."
        });
    }

    const sql = `
        SELECT
            comments.comment_id,
            comments.post_id,
            comments.user_id,
            comments.comment_text,
            comments.created_at,
            users.name AS author_name
        FROM comments
        JOIN users ON comments.user_id = users.user_id
        WHERE comments.post_id = ?
        ORDER BY comments.created_at DESC
    `;

    db.query(sql, [postId], (err, results) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: "Failed to retrieve comments."
            });
        }

        res.json({
            success: true,
            count: results.length,
            comments: results
        });
    });
});

// =====================================
// UPDATE OWN COMMENT
// PUT /api/comments/:commentId
// =====================================
router.put("/:commentId", verifyToken, (req, res) => {
    const commentId = Number(req.params.commentId);
    const { comment_text } = req.body;

    if (!Number.isInteger(commentId) || commentId <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid comment ID."
        });
    }

    if (!comment_text || !comment_text.trim()) {
        return res.status(400).json({
            success: false,
            message: "Comment cannot be empty."
        });
    }

    const sql = `
        UPDATE comments
        SET comment_text = ?
        WHERE comment_id = ? AND user_id = ?
    `;

    db.query(
        sql,
        [comment_text.trim(), commentId, req.user.userId],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: "Failed to update comment."
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Comment not found or you cannot edit it."
                });
            }

            res.json({
                success: true,
                message: "Comment updated successfully!"
            });
        }
    );
});

// =====================================
// DELETE OWN COMMENT
// DELETE /api/comments/:commentId
// =====================================
router.delete("/:commentId", verifyToken, (req, res) => {
    const commentId = Number(req.params.commentId);

    if (!Number.isInteger(commentId) || commentId <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid comment ID."
        });
    }

    const sql = `
        DELETE FROM comments
        WHERE comment_id = ? AND user_id = ?
    `;

    db.query(
        sql,
        [commentId, req.user.userId],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: "Failed to delete comment."
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Comment not found or you cannot delete it."
                });
            }

            res.json({
                success: true,
                message: "Comment deleted successfully!"
            });
        }
    );
});

module.exports = router;