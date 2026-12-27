
const express = require("express");
const router = express.Router();

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

// REGISTER
router.post("/register", async (req, res) => {
    try {
        const { name, username, email, password } = req.body;

        if (!name || !username || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 6 characters"
            });
        }

        const cleanUsername = username.replace(/^@/, "").toLowerCase();

        const existingUser = await User.findOne({
            $or: [
                { email: email.toLowerCase() },
                { username: cleanUsername }
            ]
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email or username already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            username: cleanUsername,
            email,
            password: hashedPassword
        });

        res.status(201).json({
            success: true,
            message: "Registration successful",
            user: {
                id: user._id,
                name: user.name,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Registration Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Registration failed"
        });
    }
});

// LOGIN
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                username: user.username,
                email: user.email,
                bio: user.bio,
                profileImage: user.profileImage
            }
        });

    } catch (error) {
        console.error("Login Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
});

// GET MY PROFILE
router.get("/profile", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.json({
            success: true,
            user: {
                id: user._id,
                name: user.name,
                username: user.username,
                email: user.email,
                bio: user.bio,
                profileImage: user.profileImage,
                postsCount: await require("../models/Post").countDocuments({
                    author: user._id
                }),
                followersCount: user.followers.length,
                followingCount: user.following.length
            }
        });

    } catch (error) {
        console.error("Get Profile Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch profile"
        });
    }
});

// UPDATE MY PROFILE
router.put("/profile", authMiddleware, async (req, res) => {
    try {
        const { name, username, bio, profileImage } = req.body;

        if (!name || !username) {
            return res.status(400).json({
                success: false,
                message: "Name and username are required"
            });
        }

        const cleanName = name.trim();
        const cleanUsername = username.replace(/^@/, "").trim().toLowerCase();

        if (cleanName.length > 50 || cleanUsername.length < 3 || cleanUsername.length > 30) {
            return res.status(400).json({
                success: false,
                message: "Invalid name or username length"
            });
        }

        if (!/^[a-z0-9_.]+$/.test(cleanUsername)) {
            return res.status(400).json({
                success: false,
                message: "Username can contain only letters, numbers, dots and underscores"
            });
        }

        if (bio && bio.length > 250) {
            return res.status(400).json({
                success: false,
                message: "Bio cannot exceed 250 characters"
            });
        }

        const existingUser = await User.findOne({
            username: cleanUsername,
            _id: { $ne: req.user._id }
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "This username is already taken"
            });
        }

        const updateData = {
            name: cleanName,
            username: cleanUsername,
            bio: bio || ""
        };

        if (profileImage !== undefined) {
            if (
                typeof profileImage !== "string" ||
                profileImage.length > 7 * 1024 * 1024
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Profile image is too large"
                });
            }

            updateData.profileImage = profileImage;
        }

        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            { $set: updateData },
            { new: true, runValidators: true }
        ).select("-password");

        res.json({
            success: true,
            message: "Profile updated successfully",
            user: {
                id: updatedUser._id,
                name: updatedUser.name,
                username: updatedUser.username,
                email: updatedUser.email,
                bio: updatedUser.bio,
                profileImage: updatedUser.profileImage
            }
        });

    } catch (error) {
        console.error("Update Profile Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Profile update failed"
        });
    }
});

module.exports = router;
