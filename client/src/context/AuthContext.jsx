import { createContext, useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {io} from 'socket.io-client'


const backendUrl = import.meta.env.VITE_BACKEND_URL;
// Use the backend URL from environment variables
axios.defaults.baseURL = backendUrl;
axios.defaults.timeout = 10000; // 10 seconds timeout

export const AuthContext = createContext();


export const AuthContextProvider = ({ children })=>{

    const [token,setToken]=useState(localStorage.getItem("token"));
    const [authUser,setAuthUser]=useState(null);
    const [onlineUsers,setOnlineUsers]=useState([]);
    const [socket,setSocket]=useState(null);

// check if the use is connected and if so , set the user data  and connect the socket

const checkAuth = async()=>{
    try{
       const { data }=  await axios.get("/api/auth/check");
       if(data.success){
        // The server returns 'user' in the checkAuth endpoint
        const user = data.user;
        console.log('User authenticated:', user);
        setAuthUser(user);
        connectSocket(user);
       }
    }catch(error){
        console.error('Authentication check error:', error);
        toast.error(error.message);
        // Clear token if authentication fails
        localStorage.removeItem("token");
        setToken(null);
    }
}
 
//Login function to handle user authentication and socket connection
const login = async(state,credentials)=>{
     try{
        console.log(`Attempting ${state} with:`, credentials);
        const { data } = await axios.post(`/api/auth/${state}`, credentials);
        console.log(`${state} response:`, data);
        
        if(data.success){
            // Both login and signup return userData
            const user = data.userData;
            
            // First set token in localStorage
            localStorage.setItem("token",data.token);
            // Then update token state
            setToken(data.token);
            // Set token in axios headers
            axios.defaults.headers.common["token"] = data.token;
            
            // Then set user state and connect socket
            setAuthUser(user);
            connectSocket(user);
            
            toast.success(data.message);
            // Force navigation to home page after successful login/signup
            window.location.href = "/";
        }
        else{
            toast.error(data.message)
        }
     }catch(error){
        console.error(`${state} error:`, error);
        if (error.code === 'ECONNABORTED') {
            toast.error('Request timed out. Please check your internet connection and try again.');
        } else if (!navigator.onLine) {
            toast.error('You are offline. Please check your internet connection.');
        } else if (error.message.includes('Network Error')) {
            toast.error('Network error. Please make sure the server is running at ' + backendUrl);
        } else {
            toast.error(error.response?.data?.message || error.message);
        }
     }
}
//Logout function to handle user logout and socket disconnection
const logout = async()=>{
    localStorage.removeItem("token");
    setAuthUser(null);
    setOnlineUsers([]);
    axios.defaults.headers.common["token"]=null;
    toast.success("Logout successful");
    
    // Safely disconnect socket if it exists
    if (socket) {
        socket.disconnect();
        setSocket(null);
    }
}
//update profile function to handle user profile updates
const updateProfile = async(body)=>{
    try{
        const { data } = await axios.put("/api/auth/update-profile",body);
        if(data.success){
            setAuthUser(data.user);
            toast.success("Profile updated successfully");
            return true;
        }
        else{
            // Check if this is a network error
            if (data.networkError) {
                toast.error(data.message || "Network connectivity issue detected");
            } else {
                toast.error(data.message || "Error updating profile");
            }
            return false;
        }
    }catch(error){
        console.error("Error updating profile:", error);
        // Check for network-related errors
        if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) {
            toast.error("Network connectivity issue detected. Please check your internet connection and try again.");
        } else {
            toast.error(error.response?.data?.message || error.message);
        }
        return false;
    }
}

//delete profile function to handle user profile deletion
const deleteProfile = async() => {
    // Show confirmation dialog
    if (!window.confirm("Are you sure you want to delete your profile? This action cannot be undone.")) {
        return false;
    }
    
    try {
        const { data } = await axios.delete("/api/auth/delete-profile");
        if (data.success) {
            // Clear user data and token
            localStorage.removeItem("token");
            setAuthUser(null);
            setOnlineUsers([]);
            axios.defaults.headers.common["token"] = null;
            
            // Disconnect socket
            if (socket) {
                socket.disconnect();
                setSocket(null);
            }
            
            toast.success("Profile deleted successfully");
            
            // Force a complete page reload and redirect to login page
            // This ensures all React state is completely reset
            window.location.replace("/login");
            return true;
        } else {
            toast.error(data.message);
            return false;
        }
    } catch (error) {
        console.error("Profile deletion error:", error);
        toast.error(error.response?.data?.message || error.message);
        return false;
    }
}

//delete profile image function to handle user profile image deletion
const deleteProfileImage = async() => {
    // Show confirmation dialog
    if (!window.confirm("Are you sure you want to remove your profile picture? This action cannot be undone.")) {
        return false;
    }
    
    try {
        const { data } = await axios.delete("/api/auth/delete-profile-image");
        if (data.success) {
            // Update user data with the updated user (without profile image)
            setAuthUser(data.user);
            toast.success("Profile picture removed successfully");
            return true;
        } else {
            toast.error(data.message);
            return false;
        }
    } catch (error) {
        console.error("Profile image deletion error:", error);
        toast.error(error.response?.data?.message || error.message);
        return false;
    }
}



//connect socket function to handle socket connection and online users updates
const connectSocket = (userData)=>{
  if(!userData||socket?.connected)  return;
  const newSocket=io(backendUrl,{
    query:{
      userId:userData._id
    }
  });
  newSocket.connect();
  setSocket(newSocket);

  newSocket.on("getOnlineUsers",(userIds)=>{
    setOnlineUsers(userIds);
  })
}

  // Function to check for and upload any pending profile updates
  const checkPendingProfileUpdates = async () => {
    try {
        const pendingImage = localStorage.getItem('pendingProfileImage');
        const pendingName = localStorage.getItem('pendingProfileName');
        const pendingBio = localStorage.getItem('pendingProfileBio');
        
        if (pendingImage || pendingName || pendingBio) {
            // We have pending updates to process
            const userData = {};
            if (pendingImage) userData.profilePic = pendingImage;
            if (pendingName) userData.fullName = pendingName;
            if (pendingBio) userData.bio = pendingBio;
            
            // Only proceed if we have data to update
            if (Object.keys(userData).length > 0) {
                const pendingToast = toast.loading("Uploading your pending profile updates...");
                
                try {
                    const success = await updateProfile(userData);
                    
                    if (success) {
                        toast.success("Your pending profile updates have been uploaded successfully", {
                            id: pendingToast
                        });
                        // Clear the pending data
                        localStorage.removeItem('pendingProfileImage');
                        localStorage.removeItem('pendingProfileName');
                        localStorage.removeItem('pendingProfileBio');
                    } else {
                        toast.error("Failed to upload your pending profile updates", {
                            id: pendingToast
                        });
                    }
                } catch (error) {
                    console.error("Error uploading pending profile updates:", error);
                    toast.error("Failed to upload your pending profile updates", {
                        id: pendingToast
                    });
                }
            }
        }
    } catch (error) {
        console.error("Error checking for pending profile updates:", error);
    }
  };
  
  // Initialize authentication state when component mounts or token changes
  useEffect(()=>{
    console.log('Token state changed:', token ? 'Token exists' : 'No token');
    
    if(token){
        // Set token in axios headers
        axios.defaults.headers.common["token"] = token;
        // Check authentication with the server
        checkAuth();
        // Check for pending profile updates
        checkPendingProfileUpdates();
    } else {
        // Clear auth user if no token is present
        setAuthUser(null);
        // Clear axios headers
        axios.defaults.headers.common["token"] = null;
    }
    
    // Add online/offline event listeners to handle reconnection
    const handleOnline = () => {
        toast.success("You're back online!");
        if(token) checkPendingProfileUpdates();
    };
    
    window.addEventListener('online', handleOnline);
    
    return () => {
        window.removeEventListener('online', handleOnline);
    };
  },[token])
  
  // Initial setup when component mounts
  useEffect(() => {
    // Check if token exists in localStorage on initial load
    const storedToken = localStorage.getItem("token");
    if (storedToken && storedToken !== token) {
      console.log('Found token in localStorage, setting token state');
      setToken(storedToken);
    }
  }, [])
    const value ={
       axios,
       authUser,
       onlineUsers,
       socket,
       login,
       logout,
       updateProfile,
       deleteProfile,
       deleteProfileImage
    }
    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    )

}