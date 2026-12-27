
const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

// =====================================
// GET PEOPLE YOU MAY KNOW
// IMPORTANT: Keep this route BEFORE /:id
// =====================================

router.get("/suggestions", authMiddleware, async (req, res) => {
    try {
        const currentUserId = req.user._id;

        const currentUser = await User.findById(currentUserId)
            .select("following");

        if (!currentUser) {
            return res.status(404).json({
                success: false,
                message: "Current user not found"
            });
        }

        const followingIds = (currentUser.following || []).map(
            id => id.toString()
        );

        const users = await User.find({
            _id: { $ne: currentUserId }
        })
            .select("name username profileImage followers createdAt")
            .sort({ createdAt: -1 });

        const suggestions = users.map(user => ({
            _id: user._id,
            name: user.name,
            username: user.username,
            profileImage: user.profileImage || "",
            followersCount: (user.followers || []).length,
            isFollowing: followingIds.includes(user._id.toString())
        }));

        return res.status(200).json({
            success: true,
            count: suggestions.length,
            users: suggestions
        });

    } catch (error) {
        console.error("Suggestions Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load suggested users"
        });
    }
});

// =====================================
// FOLLOW A USER
// =====================================

router.put("/:id/follow", authMiddleware, async (req, res) => {
    try {
        const currentUserId = req.user._id;
        const targetUserId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        if (currentUserId.toString() === targetUserId) {
            return res.status(400).json({
                success: false,
                message: "You cannot follow yourself"
            });
        }

        const targetUser = await User.findById(targetUserId);

        if (!targetUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const alreadyFollowing = await User.exists({
            _id: currentUserId,
            following: targetUserId
        });

        if (alreadyFollowing) {
            return res.status(400).json({
                success: false,
                message: "You are already following this user"
            });
        }

        await User.findByIdAndUpdate(currentUserId, {
            $addToSet: { following: targetUserId }
        });

        await User.findByIdAndUpdate(targetUserId, {
            $addToSet: { followers: currentUserId }
        });

        return res.json({
            success: true,
            message: `You are now following @${targetUser.username}`
        });

    } catch (error) {
        console.error("Follow Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to follow user"
        });
    }
});

// =====================================
// UNFOLLOW A USER
// =====================================

router.put("/:id/unfollow", authMiddleware, async (req, res) => {
    try {
        const currentUserId = req.user._id;
        const targetUserId = req.params.id;

        if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        if (currentUserId.toString() === targetUserId) {
            return res.status(400).json({
                success: false,
                message: "Invalid unfollow request"
            });
        }

        const targetUser = await User.findById(targetUserId);

        if (!targetUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        await User.findByIdAndUpdate(currentUserId, {
            $pull: { following: targetUserId }
        });

        await User.findByIdAndUpdate(targetUserId, {
            $pull: { followers: currentUserId }
        });

        return res.json({
            success: true,
            message: `You unfollowed @${targetUser.username}`
        });

    } catch (error) {
        console.error("Unfollow Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to unfollow user"
        });
    }
});

// =====================================
// GET FOLLOWER AND FOLLOWING LISTS
// =====================================

router.get("/:id", authMiddleware, async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        const user = await User.findById(req.params.id)
            .select("name username profileImage followers following")
            .populate("followers", "name username profileImage")
            .populate("following", "name username profileImage");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.json({
            success: true,
            followers: user.followers,
            following: user.following,
            followersCount: user.followers.length,
            followingCount: user.following.length
        });

    } catch (error) {
        console.error("Follow List Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch follow lists"
        });
    }
});

module.exports = router;
