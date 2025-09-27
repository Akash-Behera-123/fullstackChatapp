import User from "../models/User.js";
import bcrypt from "bcryptjs";
import { generateToken } from "../lib/utils.js";
import cloudinary from "../lib/cloudinary.js";

//Signup a new user
export const signup= async (req,res)=>{
    const {fullName,email,password,bio}=req.body;
    try{
       if(!fullName || !email || !password || !bio){
        return res.json({success:false,message:"missing Details"})
       }
       const user=await User.findOne({email});

       if(user){
         return res.json({success:false,message:"User already exists"})
       }
       const salt= await bcrypt.genSalt(10);
       const hashedPassword= await bcrypt.hash(password,salt);
       const newUser= await User.create({
        fullName,
        email,
        password:hashedPassword,
        bio
       });
       const token=generateToken(newUser._id);
       res.json({success:true,userData: newUser,token,message:"Account created Successfully"})
    }catch(error){
        console.log (error.message);
       res.json({success:false,message: error.message})
    }
}

// Controller to login a user
export const login = async(req,res)=>{
    try{
       const {email,password}=req.body;
       const userData=await User.findOne({email});

       const isPasswordCorrect= await bcrypt.compare(password,userData.password);
       if(!isPasswordCorrect){
        return res.json({success:false,message:"Invalid Credentials"});
       }
       const token=generateToken(userData._id);
       res.json({success:true,userData,token,message:"Login Successful"});
    }
    catch(error){
    console.log(error.message);
    res.json({success:false,message: error.message});
    }
}

// Controller to check if user is authenticated
export const checkAuth = (req,res)=>{
    res.json({success:true,user: req.user});
}

// Controller to update user profile
export const updateProfile = async (req,res)=>{
    try{
        const {profilePic,fullName,bio}=req.body;
        const userId=req.user._id;
        let updatedUser;
        
        console.log(`Updating profile for user ${userId}. Has profilePic: ${!!profilePic}`);
        
        if(!profilePic){
           console.log('No profile picture provided, updating only name and bio');
           // Update only name and bio if no profile picture is provided
           const updateData = {};
           if(fullName) updateData.fullName = fullName;
           if(bio !== undefined) updateData.bio = bio;
           updatedUser = await User.findByIdAndUpdate(userId, updateData, {new:true});
        } else {
            try {
                console.log('Profile picture provided, uploading to Cloudinary...');
                
                // Check if the base64 string is valid
                if (!profilePic || typeof profilePic !== 'string' || !profilePic.startsWith('data:image/')) {
                    return res.json({success:false, message: 'Invalid image format. Base64 data URL expected.'});
                }
                
                // Check if image data is too large (>5MB after base64 encoding)
                const base64Data = profilePic.split(',')[1];
                const sizeInBytes = (base64Data.length * 3) / 4; // Approximate size calculation
                const sizeInMB = sizeInBytes / (1024 * 1024);
                
                if (sizeInMB > 5) {
                    return res.json({success:false, message: 'Image is too large. Please use an image smaller than 5MB.'});
                }
                
                console.log('Starting Cloudinary upload...');
                
                let upload;
                let retryCount = 0;
                const maxRetries = 3;
                
                while (retryCount <= maxRetries) {
                    try {
                        // Upload the new profile picture to Cloudinary with additional options
                        upload = await cloudinary.uploader.upload(profilePic, {
                            folder: 'chat_app_profile_pics',
                            resource_type: 'auto',
                            timeout: 120000, // 120 seconds timeout
                            transformation: [
                                { width: 500, height: 500, crop: 'limit', quality: 'auto:good' }
                            ],
                            format: 'jpg'
                        });
                        
                        console.log('Cloudinary upload successful:', upload.secure_url);
                        break; // Success, exit the retry loop
                    } catch (cloudinaryError) {
                        // Check for network connectivity issues
                        if (cloudinaryError.code === 'ENOTFOUND' || cloudinaryError.code === 'ETIMEDOUT') {
                            retryCount++;
                            console.error(`Network connectivity issue with Cloudinary (Attempt ${retryCount}/${maxRetries}):`, cloudinaryError.code);
                            
                            if (retryCount <= maxRetries) {
                                // Wait before retrying (exponential backoff)
                                const delay = Math.min(1000 * Math.pow(2, retryCount), 10000);
                                console.log(`Retrying in ${delay/1000} seconds...`);
                                await new Promise(resolve => setTimeout(resolve, delay));
                            } else {
                                // All retries failed
                                console.error('All retry attempts failed');
                                return res.json({
                                    success: false,
                                    message: 'Network connectivity issue detected. Please check your internet connection and try again.',
                                    networkError: true
                                });
                            }
                        } else {
                            // Non-network error, don't retry
                            console.error('Cloudinary upload error (non-network):', cloudinaryError);
                            throw cloudinaryError;
                        }
                    }
                }
                
                // Update user with new profile picture URL, name and bio
                updatedUser = await User.findByIdAndUpdate(
                    userId, 
                    {profilePic: upload.secure_url, bio, fullName}, 
                    {new:true}
                );
            } catch (uploadError) {
                console.error('Cloudinary upload error:', JSON.stringify(uploadError, null, 2));
                
                // Extract detailed error information
                let errorDetails = '';
                if (uploadError.http_code) {
                    errorDetails += ` HTTP Code: ${uploadError.http_code}.`;
                }
                if (uploadError.error && typeof uploadError.error === 'object') {
                    errorDetails += ` Details: ${JSON.stringify(uploadError.error)}`;
                }
                
                // Provide more detailed error message
                const errorMessage = uploadError.error?.message || uploadError.message || 'Unknown error';
                return res.json({
                    success: false, 
                    message: `Failed to upload image: ${errorMessage}`,
                    details: errorDetails || 'No additional details available'
                });
            }
        }
       res.json({success:true, user: updatedUser, message:"Profile updated successfully"});
        
    }
    catch(error){
        console.log(error.message);
        res.json({success:false, message: error.message});
    }
}

// Controller to delete user profile
export const deleteProfile = async (req, res) => {
    try {
        const userId = req.user._id;
        console.log(`Deleting profile for user ${userId}`);
        
        // Find the user to get their profile picture URL
        const user = await User.findById(userId);
        if (!user) {
            return res.json({success: false, message: "User not found"});
        }
        
        // Delete the user's profile picture from Cloudinary if it exists
        if (user.profilePic && user.profilePic.includes('cloudinary')) {
            try {
                // Extract public_id from the Cloudinary URL
                const publicId = user.profilePic.split('/').pop().split('.')[0];
                console.log(`Attempting to delete image with public ID: ${publicId}`);
                
                // Delete the image from Cloudinary
                await cloudinary.uploader.destroy(`chat_app_profile_pics/${publicId}`);
                console.log('Profile picture deleted from Cloudinary');
            } catch (cloudinaryError) {
                console.error('Error deleting image from Cloudinary:', cloudinaryError);
                // Continue with user deletion even if image deletion fails
            }
        }
        
        // Delete the user from the database
        await User.findByIdAndDelete(userId);
        console.log('User deleted from database');
        
        res.json({success: true, message: "Profile deleted successfully"});
    } catch (error) {
        console.error('Profile deletion error:', error);
        res.json({success: false, message: error.message});
    }
}

// Controller to delete only the profile image
export const deleteProfileImage = async (req, res) => {
    try {
        const userId = req.user._id;
        console.log(`Deleting profile image for user ${userId}`);
        
        // Find the user to get their profile picture URL
        const user = await User.findById(userId);
        if (!user) {
            return res.json({success: false, message: "User not found"});
        }
        
        // Check if user has a profile picture
        if (!user.profilePic) {
            return res.json({success: false, message: "No profile picture to delete"});
        }
        
        // Delete the user's profile picture from Cloudinary if it exists
        if (user.profilePic.includes('cloudinary')) {
            try {
                // Extract public_id from the Cloudinary URL
                const publicId = user.profilePic.split('/').pop().split('.')[0];
                console.log(`Attempting to delete image with public ID: ${publicId}`);
                
                // Delete the image from Cloudinary
                await cloudinary.uploader.destroy(`chat_app_profile_pics/${publicId}`);
                console.log('Profile picture deleted from Cloudinary');
            } catch (cloudinaryError) {
                console.error('Error deleting image from Cloudinary:', cloudinaryError);
                return res.json({success: false, message: "Failed to delete image from cloud storage"});
            }
        }
        
        // Update the user to remove the profile picture URL
        const updatedUser = await User.findByIdAndUpdate(
            userId, 
            {profilePic: ""}, // Set to empty string or you could use null
            {new: true}
        );
        
        res.json({success: true, user: updatedUser, message: "Profile picture deleted successfully"});
    } catch (error) {
        console.error('Profile image deletion error:', error);
        res.json({success: false, message: error.message});
    }
}