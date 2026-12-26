// ==========================================
// BLOGSPACE - COMPLETE FRONTEND SCRIPT
// PART 1 OF 3
// ==========================================

const API_URL = "https://blogspace-4ykl.onrender.com/api";

// Application state
let token = sessionStorage.getItem("blogspace_token");
let currentUser = null;
let allPosts = [];
let currentPost = null;

// DOM elements
const screens = document.querySelectorAll("[data-screen]");
const navigationButtons = document.querySelectorAll("[data-screen]");

const createPostForm = document.getElementById("createPostForm");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const commentForm = document.getElementById("commentForm");

const homeGrid = document.querySelector("#home .blog-grid");
const exploreGrid = document.querySelector("#explore .blog-grid");
const myPosts = document.getElementById("myPosts");


// ==========================================
// API REQUEST FUNCTION
// ==========================================

async function apiRequest(endpoint, method = "GET", body = null) {
    const headers = {
        "Content-Type": "application/json"
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const options = {
        method,
        headers
    };

    if (body !== null) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(`${API_URL}${endpoint}`, options);

    const data = await response.json();

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
}


// ==========================================
// SCREEN NAVIGATION
// ==========================================

function showScreen(screenName) {
    document.querySelectorAll(".screen").forEach(screen => {
        screen.classList.remove("active");
    });

    const targetScreen = document.getElementById(screenName);

    if (targetScreen) {
        targetScreen.classList.add("active");
    }

    document.querySelectorAll("[data-screen]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.screen === screenName
        );
    });
}

navigationButtons.forEach(button => {
    button.addEventListener("click", () => {
        const screenName = button.dataset.screen;

        if (
            ["create", "profile", "notifications"].includes(screenName) &&
            !token
        ) {
            alert("Please login first.");
            showScreen("login");
            return;
        }

        showScreen(screenName);

        if (screenName === "profile") {
            loadProfile();
        }
    });
});


// ==========================================
// UPDATE PROFILE UI
// ==========================================

function updateProfileUI() {
    const profileName = document.querySelector("#profile .profile-card h2");
    const profileDescription = document.querySelector(
        "#profile .profile-card .page-description"
    );

    if (profileName) {
        profileName.textContent = currentUser
            ? currentUser.name
            : "Guest User";
    }

    if (profileDescription) {
        profileDescription.textContent = currentUser
            ? currentUser.email
            : "Please login to view your profile.";
    }
}


// ==========================================
// LOAD PROFILE
// ==========================================

async function loadProfile() {
    if (!token) {
        currentUser = null;
        updateProfileUI();
        return;
    }

    try {
        const data = await apiRequest("/auth/profile");

        currentUser = data.user || data.profile || data;

        updateProfileUI();

        addLogoutButton();

    } catch (error) {
        console.error("Profile Error:", error.message);

        token = null;
        currentUser = null;

        sessionStorage.removeItem("blogspace_token");

        updateProfileUI();
    }
}


// ==========================================
// LOGOUT
// ==========================================

function logout() {
    token = null;
    currentUser = null;
    currentPost = null;

    sessionStorage.removeItem("blogspace_token");

    updateProfileUI();
    loadPosts();

    alert("Logged out successfully!");

    showScreen("home");
}


// ==========================================
// ADD LOGOUT BUTTON
// ==========================================

function addLogoutButton() {
    const profileCard = document.querySelector("#profile .profile-card");

    if (!profileCard) return;

    if (document.getElementById("logoutButton")) return;

    const logoutButton = document.createElement("button");

    logoutButton.id = "logoutButton";
    logoutButton.textContent = "Logout";
    logoutButton.className = "btn btn-primary";

    logoutButton.addEventListener("click", logout);

    profileCard.appendChild(logoutButton);
}


// ==========================================
// CREATE BLOG CARD
// ==========================================

function createBlogCard(post) {
    const card = document.createElement("article");

    card.className = "blog-card";
    card.dataset.openBlog = post.post_id;

    if (post.image_url) {
        const image = document.createElement("img");

        image.src = post.image_url;
        image.alt = post.title;
        image.className = "blog-image";

        card.appendChild(image);
    }

    const content = document.createElement("div");
    content.className = "blog-card-content";

    const category = document.createElement("span");
    category.className = "blog-category";
    category.textContent = post.category || "General";

    const title = document.createElement("h3");
    title.textContent = post.title;

    const description = document.createElement("p");
    description.textContent = post.content
        ? post.content.substring(0, 120) + "..."
        : "";

    const author = document.createElement("p");
    author.className = "blog-author";
    author.textContent = "By " + (post.author_name || "Unknown");

    content.appendChild(category);
    content.appendChild(title);
    content.appendChild(description);
    content.appendChild(author);

    card.appendChild(content);

    if (
        currentUser &&
        Number(currentUser.user_id || currentUser.id) === Number(post.user_id)
    ) {
        const actions = document.createElement("div");
        actions.className = "blog-actions";

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.dataset.editPost = post.post_id;

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.dataset.deletePost = post.post_id;

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);

        card.appendChild(actions);
    }

    return card;
}


// ==========================================
// LOAD ALL BLOG POSTS
// ==========================================

async function loadPosts() {
    try {
        const data = await apiRequest("/posts");

        allPosts = data.posts || [];

        if (homeGrid) homeGrid.innerHTML = "";
        if (exploreGrid) exploreGrid.innerHTML = "";
        if (myPosts) myPosts.innerHTML = "";

        allPosts.forEach(post => {
            const card = createBlogCard(post);

            if (homeGrid) {
                homeGrid.appendChild(card.cloneNode(true));
            }

            if (exploreGrid) {
                exploreGrid.appendChild(card.cloneNode(true));
            }

            if (
                myPosts &&
                currentUser &&
                Number(currentUser.user_id || currentUser.id) === Number(post.user_id)
            ) {
                myPosts.appendChild(card.cloneNode(true));
            }
        });

        const postCount = document.getElementById("profilePostCount");

        if (postCount) {
            postCount.textContent = currentUser
                ? allPosts.filter(post =>
                    Number(post.user_id) ===
                    Number(currentUser.user_id || currentUser.id)
                ).length
                : 0;
        }

        if (allPosts.length === 0) {
            if (homeGrid) {
                homeGrid.innerHTML = "<p>No blog posts available yet.</p>";
            }

            if (exploreGrid) {
                exploreGrid.innerHTML = "<p>No blog posts available yet.</p>";
            }
        }

    } catch (error) {
        console.error("Loading Posts Error:", error.message);
    }
}
// ==========================================
// BLOGSPACE - PART 2 OF 3
// ==========================================


// ==========================================
// LOGIN
// ==========================================

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;

        try {
            const data = await apiRequest("/auth/login", "POST", {
                email,
                password
            });

            token = data.token;
            sessionStorage.setItem("blogspace_token", token);

            currentUser = data.user || data.profile || null;

            await loadProfile();
            await loadPosts();

            loginForm.reset();

            alert("Login successful!");

            showScreen("home");

        } catch (error) {
            alert(error.message);
        }
    });
}


// ==========================================
// REGISTER
// ==========================================

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = document.getElementById("registerName").value.trim();
        const email = document.getElementById("registerEmail").value.trim();
        const password = document.getElementById("registerPassword").value;

        try {
            const data = await apiRequest("/auth/register", "POST", {
                name,
                email,
                password
            });

            registerForm.reset();

            alert(data.message || "Registration successful!");

            showScreen("login");

        } catch (error) {
            alert(error.message);
        }
    });
}


// ==========================================
// CREATE BLOG POST
// ==========================================

if (createPostForm) {
    createPostForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!token) {
            alert("Please login to create a blog post.");
            showScreen("login");
            return;
        }

        const title = document.getElementById("postTitle").value.trim();
        const category = document.getElementById("postCategory").value;
        const image_url = document.getElementById("postImage").value.trim();
        const content = document.getElementById("postContent").value.trim();

        try {
            await apiRequest("/posts", "POST", {
                title,
                category,
                image_url,
                content
            });

            createPostForm.reset();

            alert("Blog post created successfully!");

            await loadPosts();

            showScreen("home");

        } catch (error) {
            alert(error.message);
        }
    });
}


// ==========================================
// OPEN BLOG DETAILS
// ==========================================

async function openBlog(postId) {
    try {
        const data = await apiRequest(`/posts/${postId}`);

        currentPost = data.post || data;

        const detailTitle = document.getElementById("detailTitle");
        const detailAuthor = document.getElementById("detailAuthor");
        const detailContent = document.getElementById("detailContent");

        if (detailTitle) {
            detailTitle.textContent = currentPost.title || "";
        }

        if (detailAuthor) {
            detailAuthor.textContent =
                currentPost.author_name || "Unknown Author";
        }

        if (detailContent) {
            detailContent.textContent = currentPost.content || "";
        }

        showScreen("blogDetails");

        await loadComments(postId);

    } catch (error) {
        alert(error.message);
    }
}


// ==========================================
// BLOG CARD CLICK EVENTS
// ==========================================

document.addEventListener("click", async (event) => {
    const editButton = event.target.closest("[data-edit-post]");
    const deleteButton = event.target.closest("[data-delete-post]");
    const blogCard = event.target.closest("[data-open-blog]");

    if (editButton) {
        await editPost(editButton.dataset.editPost);
        return;
    }

    if (deleteButton) {
        await deletePost(deleteButton.dataset.deletePost);
        return;
    }

    if (blogCard) {
        await openBlog(blogCard.dataset.openBlog);
    }
});


// ==========================================
// EDIT BLOG POST
// ==========================================

async function editPost(postId) {
    if (!token) {
        alert("Please login first.");
        showScreen("login");
        return;
    }

    try {
        const data = await apiRequest(`/posts/${postId}`);

        const post = data.post || data;

        const newTitle = prompt("Enter blog title:", post.title);

        if (newTitle === null) return;

        const newCategory = prompt("Enter category:", post.category);

        if (newCategory === null) return;

        const newContent = prompt("Enter blog content:", post.content);

        if (newContent === null) return;

        const newImage = prompt(
            "Enter image URL:",
            post.image_url || ""
        );

        if (newImage === null) return;

        if (!newTitle.trim() || !newContent.trim()) {
            alert("Title and content cannot be empty.");
            return;
        }

        await apiRequest(`/posts/${postId}`, "PUT", {
            title: newTitle.trim(),
            category: newCategory.trim(),
            content: newContent.trim(),
            image_url: newImage.trim()
        });

        alert("Blog post updated successfully!");

        await loadPosts();

    } catch (error) {
        alert(error.message);
    }
}


// ==========================================
// DELETE BLOG POST
// ==========================================

async function deletePost(postId) {
    if (!token) {
        alert("Please login first.");
        showScreen("login");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to delete this blog post?"
    );

    if (!confirmed) return;

    try {
        await apiRequest(`/posts/${postId}`, "DELETE");

        alert("Blog post deleted successfully!");

        await loadPosts();

        showScreen("home");

    } catch (error) {
        alert(error.message);
    }
}
// ==========================================
// BLOGSPACE - PART 3 OF 3
// ==========================================


// ==========================================
// LOAD COMMENTS
// ==========================================

async function loadComments(postId) {
    const commentsList = document.getElementById("commentsList");

    if (!commentsList) return;

    commentsList.innerHTML = "<p>Loading comments...</p>";

    try {
        const data = await apiRequest(`/comments/${postId}`);

        const comments = data.comments || [];

        commentsList.innerHTML = "";

        if (comments.length === 0) {
            commentsList.innerHTML = "<p>No comments yet. Be the first to comment!</p>";
            return;
        }

        comments.forEach(comment => {
            const commentCard = document.createElement("div");
            commentCard.className = "comment-card";

            const author = document.createElement("strong");
            author.textContent = comment.author_name || "User";

            const content = document.createElement("p");
            content.textContent = comment.comment_text || comment.content || "";

            commentCard.appendChild(author);
            commentCard.appendChild(content);

            const loggedInUserId = currentUser
                ? Number(currentUser.user_id || currentUser.id)
                : null;

            if (loggedInUserId === Number(comment.user_id)) {
                const editButton = document.createElement("button");

                editButton.textContent = "Edit";
                editButton.dataset.editComment = comment.comment_id;

                const deleteButton = document.createElement("button");

                deleteButton.textContent = "Delete";
                deleteButton.dataset.deleteComment = comment.comment_id;

                commentCard.appendChild(editButton);
                commentCard.appendChild(deleteButton);
            }

            commentsList.appendChild(commentCard);
        });

    } catch (error) {
        console.error("Comments Error:", error.message);
        commentsList.innerHTML = "<p>Unable to load comments.</p>";
    }
}


// ==========================================
// ADD COMMENT
// ==========================================

if (commentForm) {
    commentForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!token) {
            alert("Please login to add a comment.");
            showScreen("login");
            return;
        }

        if (!currentPost) {
            alert("Please open a blog post first.");
            return;
        }

        const commentText = document
            .getElementById("commentText")
            .value.trim();

        if (!commentText) {
            alert("Please enter a comment.");
            return;
        }

        try {
            await apiRequest(
                `/comments/${currentPost.post_id}`,
                "POST",
                {
                    comment_text: commentText
                }
            );

            commentForm.reset();

            await loadComments(currentPost.post_id);

        } catch (error) {
            alert(error.message);
        }
    });
}


// ==========================================
// EDIT AND DELETE COMMENTS
// ==========================================

document.addEventListener("click", async (event) => {
    const editButton = event.target.closest("[data-edit-comment]");
    const deleteButton = event.target.closest("[data-delete-comment]");

    if (editButton) {
        const commentId = editButton.dataset.editComment;

        const newComment = prompt("Edit your comment:");

        if (newComment === null || !newComment.trim()) return;

        try {
            await apiRequest(`/comments/${commentId}`, "PUT", {
                comment_text: newComment.trim()
            });

            await loadComments(currentPost.post_id);

            alert("Comment updated successfully!");

        } catch (error) {
            alert(error.message);
        }

        return;
    }

    if (deleteButton) {
        const commentId = deleteButton.dataset.deleteComment;

        if (!confirm("Are you sure you want to delete this comment?")) {
            return;
        }

        try {
            await apiRequest(`/comments/${commentId}`, "DELETE");

            await loadComments(currentPost.post_id);

            alert("Comment deleted successfully!");

        } catch (error) {
            alert(error.message);
        }
    }
});


// ==========================================
// SEARCH BLOG POSTS
// ==========================================

const searchBox = document.querySelector(".search-box");

if (searchBox) {
    searchBox.addEventListener("input", () => {
        const searchText = searchBox.value.toLowerCase().trim();

        const filteredPosts = allPosts.filter(post => {
            return (
                (post.title || "").toLowerCase().includes(searchText) ||
                (post.content || "").toLowerCase().includes(searchText) ||
                (post.category || "").toLowerCase().includes(searchText) ||
                (post.author_name || "").toLowerCase().includes(searchText)
            );
        });

        if (homeGrid) {
            homeGrid.innerHTML = "";

            filteredPosts.forEach(post => {
                homeGrid.appendChild(createBlogCard(post));
            });
        }

        if (exploreGrid) {
            exploreGrid.innerHTML = "";

            filteredPosts.forEach(post => {
                exploreGrid.appendChild(createBlogCard(post));
            });
        }
    });
}


// ==========================================
// INITIALIZE BLOGSPACE
// ==========================================

async function initializeBlogSpace() {
    console.log("BlogSpace Frontend Initialized!");

    if (token) {
        await loadProfile();
    } else {
        updateProfileUI();
    }

    await loadPosts();

    showScreen("home");

    console.log("BlogSpace is Ready!");
}


// ==========================================
// START APPLICATION
// ==========================================

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeBlogSpace
    );
} else {
    initializeBlogSpace();
}