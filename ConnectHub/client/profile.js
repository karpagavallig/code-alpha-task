
const API_URL = "http://localhost:5000/api";

const token = localStorage.getItem("connecthubToken");
const savedUser = JSON.parse(
    localStorage.getItem("connecthubUser") || "{}"
);

if (!token) {
    window.location.href = "index.html";
}

const profileImage = document.getElementById("profileImage");
const profileName = document.getElementById("profileName");
const profileUsername = document.getElementById("profileUsername");
const profileBio = document.getElementById("profileBio");

const postsCount = document.getElementById("postsCount");
const followersCount = document.getElementById("followersCount");
const followingCount = document.getElementById("followingCount");

const profilePosts = document.getElementById("profilePosts");

const editModal = document.getElementById("editModal");
const editProfileBtn = document.getElementById("editProfileBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const editProfileForm = document.getElementById("editProfileForm");

const editName = document.getElementById("editName");
const editUsername = document.getElementById("editUsername");
const editBio = document.getElementById("editBio");
const editProfileImage = document.getElementById("editProfileImage");

const profileMessage = document.getElementById("profileMessage");
const saveProfileBtn = document.getElementById("saveProfileBtn");

let currentProfile = null;

// API REQUEST
async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

// LOAD PROFILE
async function loadProfile() {
    try {
        const data = await apiRequest("/auth/profile");

        currentProfile = data.user;

        displayProfile(currentProfile);

        await loadMyPosts();

    } catch (error) {
        console.error("Profile Error:", error);

        profilePosts.innerHTML = `
            <div class="empty-profile-posts">
                <i class="fas fa-circle-exclamation"></i>
                <h3>Unable to load profile</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;
    }
}

// DISPLAY PROFILE
function displayProfile(user) {
    profileName.textContent = user.name;
    profileUsername.textContent = `@${user.username}`;
    profileBio.textContent = user.bio || "No bio added yet.";

    const avatar = user.profileImage ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=7541df&color=fff`;

    profileImage.src = avatar;

    postsCount.textContent = user.postsCount ?? 0;
    followersCount.textContent = user.followersCount ?? 0;
    followingCount.textContent = user.followingCount ?? 0;

    // Keep local user data updated
    const updatedUser = {
        ...savedUser,
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        bio: user.bio,
        profileImage: user.profileImage
    };

    localStorage.setItem(
        "connecthubUser",
        JSON.stringify(updatedUser)
    );
}

// LOAD MY POSTS
async function loadMyPosts() {
    try {
        const data = await apiRequest("/posts");

        const myPosts = data.posts.filter(post => {
            const authorId = post.author?._id || post.author;
            return String(authorId) === String(currentProfile.id);
        });

        postsCount.textContent = myPosts.length;

        if (myPosts.length === 0) {
            profilePosts.innerHTML = `
                <div class="empty-profile-posts">
                    <i class="fas fa-images"></i>
                    <h3>No posts yet</h3>
                    <p>Your published posts will appear here.</p>
                    <a href="home.html">Share your first post</a>
                </div>
            `;
            return;
        }

        profilePosts.innerHTML = myPosts.map(post => `
            <article class="profile-post-card">

                <p>${escapeHTML(post.caption || "")}</p>

                ${post.image ? `
                    <img src="${post.image}" alt="Post image">
                ` : ""}

                <div class="profile-post-meta">
                    <span>
                        <i class="fas fa-heart"></i>
                        ${post.likes?.length || 0} Likes
                    </span>

                    <span>
                        <i class="fas fa-comment"></i>
                        ${post.comments?.length || 0} Comments
                    </span>

                    <span>${formatDate(post.createdAt)}</span>
                </div>

            </article>
        `).join("");

    } catch (error) {
        console.error("Posts Error:", error.message);

        profilePosts.innerHTML = `
            <div class="empty-profile-posts">
                <h3>Unable to load posts</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;
    }
}

// ESCAPE HTML
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// FORMAT DATE
function formatDate(date) {
    if (!date) return "";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

// OPEN EDIT MODAL
editProfileBtn.addEventListener("click", () => {
    if (!currentProfile) return;

    editName.value = currentProfile.name || "";
    editUsername.value = currentProfile.username || "";
    editBio.value = currentProfile.bio || "";

    editProfileImage.value = "";
    profileMessage.textContent = "";

    editModal.classList.add("show");
});

// CLOSE MODAL
closeModalBtn.addEventListener("click", () => {
    editModal.classList.remove("show");
});

editModal.addEventListener("click", event => {
    if (event.target === editModal) {
        editModal.classList.remove("show");
    }
});

// CONVERT IMAGE TO BASE64
function convertImageToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(
            new Error("Unable to read selected image")
        );

        reader.readAsDataURL(file);
    });
}

// SAVE PROFILE
editProfileForm.addEventListener("submit", async event => {
    event.preventDefault();

    try {
        saveProfileBtn.disabled = true;
        saveProfileBtn.textContent = "Saving...";

        profileMessage.textContent = "";

        const name = editName.value.trim();
        const username = editUsername.value.trim();
        const bio = editBio.value.trim();

        if (!name || !username) {
            throw new Error("Name and username are required.");
        }

        const profileData = {
            name,
            username,
            bio
        };

        const selectedImage = editProfileImage.files[0];

        if (selectedImage) {
            if (!selectedImage.type.startsWith("image/")) {
                throw new Error("Please select a valid image.");
            }

            if (selectedImage.size > 5 * 1024 * 1024) {
                throw new Error("Image must be smaller than 5 MB.");
            }

            profileData.profileImage =
                await convertImageToBase64(selectedImage);
        }

        const data = await apiRequest("/auth/profile", {
            method: "PUT",
            body: JSON.stringify(profileData)
        });

        currentProfile = {
            ...currentProfile,
            ...data.user
        };

        displayProfile(currentProfile);

        profileMessage.style.color = "green";
        profileMessage.textContent = "Profile updated successfully!";

        setTimeout(() => {
            editModal.classList.remove("show");
        }, 1000);

    } catch (error) {
        profileMessage.style.color = "red";
        profileMessage.textContent = error.message;

    } finally {
        saveProfileBtn.disabled = false;
        saveProfileBtn.innerHTML =
            '<i class="fas fa-save"></i> Save Changes';
    }
});

// LOGOUT
document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem("connecthubToken");
    localStorage.removeItem("connecthubUser");

    window.location.href = "index.html";
});

// START
loadProfile();
