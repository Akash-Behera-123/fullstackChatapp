import express from "express";
import { checkAuth, login, signup, updateProfile, deleteProfile, deleteProfileImage } from "../controllers/userController.js";
import { protectRoute } from "../middleware/auth.js";
import cloudinary from '../lib/cloudinary.js';

const userRouter=express.Router();

userRouter.post("/signup",signup);
userRouter.post("/login",login);

// Test route for Cloudinary connectivity
userRouter.get('/test-cloudinary', async (req, res) => {
    try {
        // Test Cloudinary connectivity by getting account info
        const result = await cloudinary.api.ping();
        res.json({ success: true, message: 'Cloudinary connection successful', result });
    } catch (error) {
        console.error('Cloudinary test error:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Cloudinary connection failed', 
            error: error.message,
            details: error.error || 'No additional details'
        });
    }
});

userRouter.get("/check",protectRoute,checkAuth);
userRouter.put("/update-profile",protectRoute,updateProfile);
userRouter.delete("/delete-profile",protectRoute,deleteProfile);
userRouter.delete("/delete-profile-image",protectRoute,deleteProfileImage);

export default userRouter;
