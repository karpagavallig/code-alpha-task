
// ==========================================
// CONNECTHUB - HOME DASHBOARD
// File: client/home.js
// ==========================================

const API_URL = "http://localhost:5000/api";

const token = localStorage.getItem("connecthubToken");
const savedUser = localStorage.getItem("connecthubUser");

if (!token || !savedUser) {
    window.location.href = "index.html";
}

let currentUser = {};
try {
    currentUser = JSON.parse(savedUser || "{}");
} catch (error) {
    currentUser = {};
}

const currentUserId = String(currentUser._id || currentUser.id || "");

let allPosts = [];
let selectedImage = "";

// ==========================================
// API REQUEST HELPER
// ==========================================

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...(options.headers || {})
        }
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
        localStorage.removeItem("connecthubToken");
        localStorage.removeItem("connecthubUser");
        window.location.href = "index.html";
        throw new Error("Session expired. Please login again.");
    }

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
}

// ==========================================
// COMMON HELPERS
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function getAvatar(user) {
    if (user && user.profileImage) {
        return user.profileImage;
    }

    return "https://ui-avatars.com/api/?name=ConnectHub&background=7c3aed&color=fff";
}

function getElement(id) {
    return document.getElementById(id);
}

function displayUser(elementId, value) {
    const element = getElement(elementId);

    if (element) {
        element.textContent = value || "";
    }
}

// ==========================================
// LOAD PROFILE
// ==========================================

async function loadProfile() {
    try {
        const data = await apiRequest("/auth/profile");

        const user = data.user || data;

        currentUser = user;

        localStorage.setItem("connecthubUser", JSON.stringify(user));

        displayUser("sidebarName", user.name);
        displayUser("sidebarUsername", user.username ? `@${user.username}` : "");

        const avatar = getAvatar(user);

        ["navProfileImage", "sidebarProfileImage", "postProfileImage"]
            .forEach(id => {
                const image = getElement(id);
                if (image) image.src = avatar;
            });

        displayUser("sidebarPostsCount", user.postsCount ?? 0);
        displayUser("sidebarFollowersCount", user.followersCount ?? 0);
        displayUser("sidebarFollowingCount", user.followingCount ?? 0);

    } catch (error) {
        console.error("Profile loading error:", error);
    }
}

// ==========================================
// LOAD PEOPLE SUGGESTIONS
// ==========================================

async function loadSuggestions() {
    const container = getElement("suggestionsContainer");

    if (!container) return;

    try {
        const data = await apiRequest("/follow/suggestions");

        const users = data.users || data.suggestions || [];

        if (!users.length) {
            container.innerHTML = "<p>No suggestions available.</p>";
            return;
        }

        container.innerHTML = users.map(user => {
            const userId = user._id || user.id;

            return `
                <div class="suggestion-item">
                    <img
                        src="${escapeHTML(getAvatar(user))}"
                        alt="Profile"
                        class="suggestion-avatar"
                    >

                    <div class="suggestion-info">
                        <strong>${escapeHTML(user.name)}</strong>
                        <small>@${escapeHTML(user.username || "")}</small>
                    </div>

                    <button
                        class="follow-btn"
                        data-action="follow"
                        data-user-id="${escapeHTML(userId)}"
                    >
                        Follow
                    </button>
                </div>
            `;
        }).join("");

    } catch (error) {
        console.error("Suggestions error:", error);
        container.innerHTML = "<p>Unable to load suggestions.</p>";
    }
}

// ==========================================
// FOLLOW / UNFOLLOW
// ==========================================

document.addEventListener("click", async event => {
    const button = event.target.closest("[data-action='follow'], [data-action='unfollow']");

    if (!button) return;

    const userId = button.dataset.userId;
    const action = button.dataset.action;

    if (!userId) return;

    try {
        button.disabled = true;

        await apiRequest(`/follow/${userId}`, {
            method: action === "follow" ? "POST" : "DELETE"
        });

        await loadSuggestions();
        await loadProfile();

    } catch (error) {
        alert(error.message);
        button.disabled = false;
    }
});

// ==========================================
// IMAGE PREVIEW
// ==========================================

const postImageInput = getElement("postImage");

if (postImageInput) {
    postImageInput.addEventListener("change", function () {
        const file = this.files[0];

        if (!file) {
            selectedImage = "";
            return;
        }

        if (!file.type.startsWith("image/")) {
            alert("Please select an image file.");
            this.value = "";
            return;
        }

        const reader = new FileReader();

        reader.onload = function (event) {
            selectedImage = event.target.result;

            const preview = getElement("imagePreview");

            if (preview) {
                preview.src = selectedImage;
                preview.style.display = "block";
            }
        };

        reader.readAsDataURL(file);
    });
}

// ==========================================
// CREATE POST
// ==========================================

const publishButton = getElement("publishPostBtn");

if (publishButton) {
    publishButton.addEventListener("click", publishPost);
}

async function publishPost() {
    const textInput = getElement("postText");

    const caption = textInput ? textInput.value.trim() : "";

    if (!caption && !selectedImage) {
        alert("Write something or select an image.");
        return;
    }

    try {
        if (publishButton) publishButton.disabled = true;

        await apiRequest("/posts", {
            method: "POST",
            body: JSON.stringify({
                caption,
                image: selectedImage
            })
        });

        if (textInput) textInput.value = "";

        if (postImageInput) postImageInput.value = "";

        selectedImage = "";

        const preview = getElement("imagePreview");

        if (preview) {
            preview.src = "";
            preview.style.display = "none";
        }

        await loadPosts();
        await loadProfile();

        alert("Post published successfully!");

    } catch (error) {
        alert(error.message);
    } finally {
        if (publishButton) publishButton.disabled = false;
    }
}

// ==========================================
// LOAD POSTS
// ==========================================

async function loadPosts() {
    const container = getElement("postsContainer");

    if (!container) return;

    try {
        container.innerHTML = "<p>Loading posts...</p>";

        const data = await apiRequest("/posts");

        allPosts = data.posts || [];

        renderPosts();

    } catch (error) {
        console.error("Posts loading error:", error);
        container.innerHTML = "<p>Unable to load posts.</p>";
    }
}

// ==========================================
// RENDER POSTS
// ==========================================

function renderPosts() {
    const container = getElement("postsContainer");

    if (!container) return;

    let posts = [...allPosts];

    const filter = getElement("feedFilter");

    if (filter && filter.value === "popular") {
        posts.sort((a, b) => {
            return (b.likes?.length || 0) - (a.likes?.length || 0);
        });
    }

    if (!posts.length) {
        container.innerHTML = "<p>No posts yet. Be the first to share!</p>";
        return;
    }

    container.innerHTML = posts.map(post => {
        const author = post.author || {};

        const postId = post._id;

        const authorId = String(author._id || author.id || "");

        const isOwnPost = authorId === currentUserId;

        const likes = post.likes || [];
        const comments = post.comments || [];

        const isLiked = likes.some(like => {
            const likeId = String(
                like._id || like.id || like
            );

            return likeId === currentUserId;
        });

        const date = post.createdAt
            ? new Date(post.createdAt).toLocaleString()
            : "";

        return `
            <div class="post-card" data-post-id="${escapeHTML(postId)}">

                <div class="post-header">

                    <img
                        src="${escapeHTML(getAvatar(author))}"
                        alt="Profile"
                        class="post-avatar"
                    >

                    <div class="post-author-info">
                        <strong>${escapeHTML(author.name || "User")}</strong>
                        <small>@${escapeHTML(author.username || "")}</small>
                        <small>${escapeHTML(date)}</small>
                    </div>

                    ${isOwnPost ? `
                        <div class="post-owner-actions">
                            <button
                                type="button"
                                data-action="edit-post"
                                data-post-id="${escapeHTML(postId)}"
                                class="edit-post-btn"
                            >
                                Edit
                            </button>

                            <button
                                type="button"
                                data-action="delete-post"
                                data-post-id="${escapeHTML(postId)}"
                                class="delete-post-btn"
                            >
                                Delete
                            </button>
                        </div>
                    ` : ""}

                </div>

                ${post.caption ? `
                    <p class="post-caption">${escapeHTML(post.caption)}</p>
                ` : ""}

                ${post.image ? `
                    <img
                        src="${escapeHTML(post.image)}"
                        alt="Post image"
                        class="post-image"
                    >
                ` : ""}

                <div class="post-stats">
                    <span>${likes.length} Likes</span>
                    <span>${comments.length} Comments</span>
                </div>

                <div class="post-actions">

                    <button
                        type="button"
                        data-action="like"
                        data-post-id="${escapeHTML(postId)}"
                    >
                        ${isLiked ? "❤️ Liked" : "🤍 Like"}
                    </button>

                    <button
                        type="button"
                        data-action="focus-comment"
                        data-post-id="${escapeHTML(postId)}"
                    >
                        💬 Comment
                    </button>

                </div>

                <div class="comments-section">

                    ${comments.map(comment => {
                        const commentUser = comment.user || {};

                        return `
                            <div class="comment-item">
                                <strong>
                                    ${escapeHTML(commentUser.name || "User")}
                                </strong>
                                <span>${escapeHTML(comment.text || "")}</span>
                            </div>
                        `;
                    }).join("")}

                    <form
                        class="comment-form"
                        data-post-id="${escapeHTML(postId)}"
                    >
                        <input
                            type="text"
                            name="comment"
                            placeholder="Write a comment..."
                            required
                        >

                        <button type="submit">Send</button>
                    </form>

                </div>

            </div>
        `;
    }).join("");
}

// ==========================================
// EDIT AND DELETE POSTS
// ==========================================

document.addEventListener("click", async event => {

    // EDIT POST
    const editButton = event.target.closest("[data-action='edit-post']");

    if (editButton) {
        const postId = editButton.dataset.postId;

        const post = allPosts.find(item => item._id === postId);

        if (!post) return;

        const newCaption = prompt("Edit your post:", post.caption || "");

        if (newCaption === null) return;

        if (!newCaption.trim() && !post.image) {
            alert("A post must contain text or an image.");
            return;
        }

        try {
            editButton.disabled = true;

            await apiRequest(`/posts/${postId}`, {
                method: "PUT",
                body: JSON.stringify({
                    caption: newCaption.trim()
                })
            });

            alert("Post updated successfully!");

            await loadPosts();

        } catch (error) {
            alert(error.message);
        } finally {
            editButton.disabled = false;
        }

        return;
    }

    // DELETE POST
    const deleteButton = event.target.closest("[data-action='delete-post']");

    if (deleteButton) {
        const postId = deleteButton.dataset.postId;

        const confirmed = confirm("Are you sure you want to delete this post?");

        if (!confirmed) return;

        try {
            deleteButton.disabled = true;

            await apiRequest(`/posts/${postId}`, {
                method: "DELETE"
            });

            alert("Post deleted successfully!");

            await loadPosts();
            await loadProfile();

        } catch (error) {
            alert(error.message);
        } finally {
            deleteButton.disabled = false;
        }

        return;
    }

    // LIKE POST
    const likeButton = event.target.closest("[data-action='like']");

    if (likeButton) {
        const postId = likeButton.dataset.postId;

        try {
            await apiRequest(`/posts/${postId}/like`, {
                method: "PUT"
            });

            await loadPosts();

        } catch (error) {
            alert(error.message);
        }

        return;
    }

    // FOCUS COMMENT INPUT
    const commentButton = event.target.closest("[data-action='focus-comment']");

    if (commentButton) {
        const postCard = commentButton.closest(".post-card");
        const commentInput = postCard?.querySelector("input[name='comment']");

        if (commentInput) {
            commentInput.focus();
        }
    }
});

// ==========================================
// ADD COMMENT
// ==========================================

document.addEventListener("submit", async event => {
    const form = event.target.closest(".comment-form");

    if (!form) return;

    event.preventDefault();

    const postId = form.dataset.postId;
    const input = form.querySelector("input[name='comment']");
    const text = input.value.trim();

    if (!text) return;

    try {
        const button = form.querySelector("button");

        if (button) button.disabled = true;

        await apiRequest(`/posts/${postId}/comment`, {
            method: "POST",
            body: JSON.stringify({ text })
        });

        await loadPosts();

    } catch (error) {
        alert(error.message);
    }
});

// ==========================================
// FEED FILTER
// ==========================================

const feedFilter = getElement("feedFilter");

if (feedFilter) {
    feedFilter.addEventListener("change", renderPosts);
}

// ==========================================
// LOGOUT
// ==========================================

const logoutButton = getElement("logoutBtn");

if (logoutButton) {
    logoutButton.addEventListener("click", function () {
        localStorage.removeItem("connecthubToken");
        localStorage.removeItem("connecthubUser");

        window.location.href = "index.html";
    });
}

// ==========================================
// INITIALIZE DASHBOARD
// ==========================================

async function initializeDashboard() {
    await loadProfile();
    await loadPosts();
    await loadSuggestions();
}

initializeDashboard();
