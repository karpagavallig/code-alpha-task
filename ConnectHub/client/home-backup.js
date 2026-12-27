
const API_URL = "http://localhost:5000/api";

// Authentication
const token = localStorage.getItem("connecthubToken");
const userData = localStorage.getItem("connecthubUser");

if (!token || !userData) {
    window.location.href = "index.html";
}

const currentUser = JSON.parse(userData || "{}");
const currentUserId = String(currentUser.id || currentUser._id || "");

// DOM Elements
const sidebarName = document.getElementById("sidebarName");
const sidebarUsername = document.getElementById("sidebarUsername");

const navProfileImage = document.getElementById("navProfileImage");
const sidebarProfileImage = document.getElementById("sidebarProfileImage");
const postProfileImage = document.getElementById("postProfileImage");

const postText = document.getElementById("postText");
const postImage = document.getElementById("postImage");
const imagePreview = document.getElementById("imagePreview");

const publishPostBtn = document.getElementById("publishPostBtn");
const postsContainer = document.getElementById("postsContainer");
const logoutBtn = document.getElementById("logoutBtn");

const suggestionsContainer = document.getElementById("suggestionsContainer");

let posts = [];
let selectedImage = null;

// API Request Helper
async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

// Display User Details
function displayUser() {
    sidebarName.textContent = currentUser.name || "ConnectHub User";
    sidebarUsername.textContent = "@" + (currentUser.username || "user");

    const avatar = getAvatar(currentUser);

    navProfileImage.src = avatar;
    sidebarProfileImage.src = avatar;
    postProfileImage.src = avatar;
}

displayUser();

// Escape HTML
function escapeHTML(value) {
    return String(value || "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// Get Profile Image
function getAvatar(user) {
    if (user && user.profileImage) {
        if (
            user.profileImage.startsWith("data:") ||
            user.profileImage.startsWith("http://") ||
            user.profileImage.startsWith("https://")
        ) {
            return user.profileImage;
        }

        return `${API_URL.replace("/api", "")}${user.profileImage}`;
    }

    const name = user?.name || "User";

    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=7541df&color=fff`;
}

// =====================================
// PEOPLE YOU MAY KNOW
// =====================================

// Load registered users from MongoDB
async function loadSuggestions() {
    if (!suggestionsContainer) {
        console.error("Suggestions container not found in home.html");
        return;
    }

    try {
        suggestionsContainer.innerHTML = `
            <p class="suggestions-loading">Loading people...</p>
        `;

        const data = await apiRequest("/follow/suggestions");

        const users = data.users || [];

        renderSuggestions(users);

    } catch (error) {
        console.error("Suggestions Error:", error);

        suggestionsContainer.innerHTML = `
            <p class="suggestions-loading">
                Unable to load people.
                <button onclick="loadSuggestions()">Try Again</button>
            </p>
        `;
    }
}

// Display registered users
function renderSuggestions(users) {
    suggestionsContainer.innerHTML = "";

    if (users.length === 0) {
        suggestionsContainer.innerHTML = `
            <div class="suggestions-empty">
                <p>No other registered users yet.</p>
                <small>Invite your friends to join ConnectHub!</small>
            </div>
        `;
        return;
    }

    users.forEach(user => {
        const userCard = document.createElement("div");

        userCard.className = "suggestion";

        const avatar = getAvatar(user);

        userCard.innerHTML = `
            <img
                src="${escapeHTML(avatar)}"
                alt="${escapeHTML(user.name)}"
            >

            <div class="suggestion-info">
                <strong>${escapeHTML(user.name)}</strong>

                <span>
                    @${escapeHTML(user.username)}
                </span>

                <small>
                    ${user.followersCount || 0} followers
                </small>
            </div>

            <button
                class="follow-btn"
                data-user-id="${escapeHTML(user._id)}"
                data-following="${user.isFollowing ? "true" : "false"}"
                data-action="toggle-follow"
            >
                ${user.isFollowing ? "Unfollow" : "Follow"}
            </button>
        `;

        suggestionsContainer.appendChild(userCard);
    });
}

// Follow and Unfollow button handling
suggestionsContainer.addEventListener("click", async function (event) {
    const button = event.target.closest(
        'button[data-action="toggle-follow"]'
    );

    if (!button) return;

    const userId = button.dataset.userId;
    const isFollowing = button.dataset.following === "true";

    try {
        button.disabled = true;
        button.textContent = "Please wait...";

        const endpoint = isFollowing
            ? `/follow/${userId}/unfollow`
            : `/follow/${userId}/follow`;

        const result = await apiRequest(endpoint, {
            method: "PUT"
        });

        alert(result.message);

        await loadSuggestions();

        // Refresh the logged-in user's profile data
        await refreshCurrentUser();

    } catch (error) {
        alert(error.message);

        await loadSuggestions();

    } finally {
        button.disabled = false;
    }
});

// Refresh logged-in user information
async function refreshCurrentUser() {
    try {
        const data = await apiRequest("/auth/profile");

        const profile = data.user || data.profile || data;

        if (profile && (profile._id || profile.id)) {
            const updatedUser = {
                ...currentUser,
                ...profile
            };

            localStorage.setItem(
                "connecthubUser",
                JSON.stringify(updatedUser)
            );

            Object.assign(currentUser, updatedUser);

            displayUser();
        }

    } catch (error) {
        console.error("Profile refresh error:", error.message);
    }
}

// =====================================
// IMAGE SELECTION
// =====================================

postImage.addEventListener("change", function () {
    const file = this.files[0];

    if (!file) {
        selectedImage = null;
        imagePreview.innerHTML = "";
        return;
    }

    if (!file.type.startsWith("image/")) {
        alert("Please select an image file.");
        this.value = "";
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        alert("Image size must be less than 5 MB.");
        this.value = "";
        return;
    }

    selectedImage = file;

    const reader = new FileReader();

    reader.onload = function (event) {
        imagePreview.innerHTML = `
            <img src="${event.target.result}" alt="Post preview">
        `;
    };

    reader.readAsDataURL(file);
});

// Convert Image to Base64
function getImageData(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Unable to read image"));

        reader.readAsDataURL(file);
    });
}

// =====================================
// PUBLISH POST
// =====================================

publishPostBtn.addEventListener("click", async function () {
    const caption = postText.value.trim();

    if (!caption && !selectedImage) {
        alert("Please write something or select an image.");
        return;
    }

    try {
        publishPostBtn.disabled = true;
        publishPostBtn.textContent = "Publishing...";

        let imageData = "";

        if (selectedImage) {
            imageData = await getImageData(selectedImage);
        }

        await apiRequest("/posts", {
            method: "POST",
            body: JSON.stringify({
                caption,
                image: imageData
            })
        });

        postText.value = "";
        postImage.value = "";
        selectedImage = null;
        imagePreview.innerHTML = "";

        await loadPosts();

        alert("Post published successfully!");

    } catch (error) {
        alert(error.message);

    } finally {
        publishPostBtn.disabled = false;
        publishPostBtn.innerHTML = "Publish Post";
    }
});

// =====================================
// LOAD POSTS FROM MONGODB
// =====================================

async function loadPosts() {
    try {
        postsContainer.innerHTML = `
            <div class="empty-feed">
                <p>Loading posts...</p>
            </div>
        `;

        const data = await apiRequest("/posts");

        posts = data.posts || [];

        renderPosts();

    } catch (error) {
        postsContainer.innerHTML = `
            <div class="empty-feed">
                <h3>Unable to load posts</h3>
                <p>${escapeHTML(error.message)}</p>
                <button onclick="loadPosts()">Try Again</button>
            </div>
        `;
    }
}

// =====================================
// RENDER POSTS
// =====================================

function renderPosts() {
    postsContainer.innerHTML = "";

    if (posts.length === 0) {
        postsContainer.innerHTML = `
            <div class="empty-feed">
                <i class="fas fa-comments"></i>
                <h3>Your feed starts here!</h3>
                <p>Share your first moment with the ConnectHub community.</p>
            </div>
        `;

        return;
    }

    posts.forEach(post => {
        const author = post.author || {};

        const authorName = author.name || "ConnectHub User";
        const authorUsername = author.username || "user";
        const avatar = getAvatar(author);

        const liked = (post.likes || []).some(
            id => String(id?._id || id) === currentUserId
        );

        const commentsHTML = (post.comments || []).map(comment => {
            const commentUser = comment.user || {};

            return `
                <div class="comment-item">
                    <strong>${escapeHTML(commentUser.name || "User")}:</strong>
                    ${escapeHTML(comment.text)}
                </div>
            `;
        }).join("");

        const postCard = document.createElement("article");
        postCard.className = "post-card";

        postCard.innerHTML = `
            <div class="post-header">
                <img src="${escapeHTML(avatar)}" alt="Profile">

                <div class="post-user-info">
                    <strong>${escapeHTML(authorName)}</strong>
                    <span>
                        @${escapeHTML(authorUsername)} ·
                        ${new Date(post.createdAt).toLocaleString()}
                    </span>
                </div>
            </div>

            ${post.caption
                ? `<p class="post-caption">${escapeHTML(post.caption)}</p>`
                : ""}

            ${post.image
                ? `<img class="post-image" src="${escapeHTML(post.image)}" alt="Post image">`
                : ""}

            <div class="post-interactions">

                <button
                    class="${liked ? "liked" : ""}"
                    data-action="like"
                    data-id="${escapeHTML(post._id)}">

                    <i class="fas fa-heart"></i>
                    ${(post.likes || []).length} Likes
                </button>

                <button
                    data-action="focus-comment"
                    data-id="${escapeHTML(post._id)}">

                    <i class="fas fa-comment"></i>
                    ${(post.comments || []).length} Comments
                </button>

            </div>

            <div class="comment-section">

                <div class="comments-list">
                    ${commentsHTML}
                </div>

                <form class="comment-form" data-id="${escapeHTML(post._id)}">

                    <input
                        type="text"
                        name="comment"
                        placeholder="Write a comment..."
                        required
                        maxlength="500">

                </form>

            </div>
        `;

        postsContainer.appendChild(postCard);
    });
}

// =====================================
// HANDLE LIKES AND COMMENT FOCUS
// =====================================

postsContainer.addEventListener("click", async function (event) {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const postId = button.dataset.id;

    if (button.dataset.action === "like") {
        try {
            button.disabled = true;

            await apiRequest(`/posts/${postId}/like`, {
                method: "PUT"
            });

            await loadPosts();

        } catch (error) {
            alert(error.message);
            button.disabled = false;
        }
    }

    if (button.dataset.action === "focus-comment") {
        const form = button.closest(".post-card")
            .querySelector(".comment-form");

        form.querySelector("input").focus();
    }
});

// =====================================
// ADD COMMENTS TO MONGODB
// =====================================

postsContainer.addEventListener("submit", async function (event) {
    if (!event.target.classList.contains("comment-form")) return;

    event.preventDefault();

    const form = event.target;
    const postId = form.dataset.id;

    const input = form.querySelector("input");
    const commentText = input.value.trim();

    if (!commentText) return;

    try {
        input.disabled = true;

        await apiRequest(`/posts/${postId}/comment`, {
            method: "POST",
            body: JSON.stringify({
                text: commentText
            })
        });

        await loadPosts();

    } catch (error) {
        alert(error.message);

    } finally {
        input.disabled = false;
    }
});

// =====================================
// LOGOUT
// =====================================

logoutBtn.addEventListener("click", function () {
    if (confirm("Are you sure you want to logout?")) {
        localStorage.removeItem("connecthubToken");
        localStorage.removeItem("connecthubUser");

        window.location.href = "index.html";
    }
});

// =====================================
// INITIAL LOAD
// =====================================

loadPosts();
loadSuggestions();
