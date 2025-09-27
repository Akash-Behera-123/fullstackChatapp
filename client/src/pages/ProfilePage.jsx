import React, { useContext, useState } from 'react'
import assets from '../assets/assets'
import { useNavigate } from 'react-router-dom'
import { AuthContext } from '../context/AuthContext'
import toast from 'react-hot-toast'

const ProfilePage = () => {
  const {authUser, updateProfile, deleteProfile, deleteProfileImage}=useContext(AuthContext)

  const [selectedImg, setSelectedImg] = useState(null)
  const navigate = useNavigate();
  const [name, setName] = useState(authUser.fullName)
  const [bio, setBio] = useState(authUser.bio)
  const [isLoading, setIsLoading] = useState(false)
  
  // Function to handle image selection and validation
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    // Check file type
    if (!file.type.match('image.*')) {
      toast.error('Please select an image file');
      return;
    }
    
    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size should be less than 5MB');
      return;
    }
    
    // Store the pending profile data in localStorage as a fallback
    try {
      localStorage.setItem('pendingProfileName', name);
      localStorage.setItem('pendingProfileBio', bio);
    } catch (storageError) {
      console.warn('Could not store profile data in localStorage:', storageError);
      // Continue anyway - this is just a fallback
    }
    
    setSelectedImg(file);
  }
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      // Handle profile update without image
      if(!selectedImg){
        const success = await updateProfile({fullName: name, bio});
        if(success) {
          navigate('/');
        }
        return;
      }
      
      // Compress and validate image before upload
      const compressAndReadImage = (file) => {
        return new Promise((resolve, reject) => {
          // Check file size before processing
          const fileSizeMB = file.size / (1024 * 1024);
          if (fileSizeMB > 10) {
            reject(new Error(`Image is too large (${fileSizeMB.toFixed(2)}MB). Please select an image smaller than 10MB.`));
            return;
          }
          
          // Create an image element to load the file
          const img = new Image();
          
          // Set a timeout to prevent hanging on large images
          const timeout = setTimeout(() => {
            reject(new Error('Image processing timed out. Please try a smaller image.'));
          }, 10000); // 10 second timeout
          
          // Create a blob URL from the file
          const url = URL.createObjectURL(file);
          
          img.onload = function() {
            clearTimeout(timeout);
            try {
              // Create canvas for compression
              const canvas = document.createElement('canvas');
              
              // Calculate new dimensions (max 500px width/height while maintaining aspect ratio)
              let width = img.width;
              let height = img.height;
              const maxSize = 500; // Reduced from 800px to 500px for smaller file size
              
              if (width > height && width > maxSize) {
                height = Math.round((height * maxSize) / width);
                width = maxSize;
              } else if (height > maxSize) {
                width = Math.round((width * maxSize) / height);
                height = maxSize;
              }
              
              // Set canvas dimensions and draw image
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              ctx.fillStyle = '#FFFFFF'; // White background
              ctx.fillRect(0, 0, width, height);
              ctx.drawImage(img, 0, 0, width, height);
              
              // Get compressed image as data URL (JPEG at 70% quality for better compression)
              const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
              
              // Check final size of base64 string
              const base64Size = Math.round((dataUrl.length * 3) / 4) / (1024 * 1024);
              console.log(`Compressed image size: ${base64Size.toFixed(2)}MB`);
              
              if (base64Size > 5) {
                URL.revokeObjectURL(url); // Clean up the blob URL
                reject(new Error(`Image is still too large after compression (${base64Size.toFixed(2)}MB). Please select a smaller image.`));
              } else {
                URL.revokeObjectURL(url); // Clean up the blob URL
                resolve(dataUrl);
              }
            } catch (err) {
              URL.revokeObjectURL(url); // Clean up the blob URL
              reject(new Error('Failed to compress image: ' + err.message));
            }
          };
          
          img.onerror = () => {
            clearTimeout(timeout);
            URL.revokeObjectURL(url); // Clean up the blob URL
            reject(new Error('Failed to load image. The file may be corrupted or not a valid image.'));
          };
          
          // Set the image source to start loading
          img.src = url;
        });
      };
      
      try {
        // Show loading toast for image processing
        const loadingToast = toast.loading('Processing image...');
        
        let base64Image;
        try {
          // Compress and convert image to base64
          base64Image = await compressAndReadImage(selectedImg);
          
          // Validate base64 string
          if (!base64Image || !base64Image.startsWith('data:image/')) {
            throw new Error('Invalid image format after processing');
          }
          
          // Update toast message
          toast.loading('Image processed successfully. Uploading...', { id: loadingToast });
        } catch (imageError) {
          // Handle image processing errors
          console.error('Image processing error:', imageError);
          toast.error(imageError.message || 'Failed to process the image', { id: loadingToast });
          throw imageError; // Re-throw to stop the profile update process
        }
        
        try {
          // Update profile with compressed image
          const success = await updateProfile({profilePic: base64Image, fullName: name, bio});
          
          // Dismiss loading toast
          toast.dismiss(loadingToast);
          
          if(success) {
            navigate('/');
          }
        } catch (updateError) {
          // Handle profile update errors
          toast.dismiss(loadingToast);
          console.error('Profile update error:', updateError);
          
          // Check for network connectivity issues
          const errorMessage = updateError.response?.data?.message || updateError.message || '';
          if (errorMessage.includes('ENOTFOUND') || errorMessage.includes('Failed to upload image')) {
            toast.error('Network connectivity issue detected. Please check your internet connection and try again.');
          } else {
            toast.error('Failed to update profile: ' + errorMessage || 'Server error');
          }
        }
      } catch (fileError) {
        // This will only catch image processing errors that were re-thrown
        setIsLoading(false);
      }
    } catch (error) {
      console.error('Profile update error:', error);
      toast.error(error.response?.data?.message || error.message || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className='min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4'>
      <div className='w-full max-w-4xl'>
                 {/* Header */}
         <div className='text-center mb-8'>
           <div className='flex items-center justify-center gap-4 mb-4'>
             <img src={assets.logo_big} alt="QuickChat Logo" className='w-16 h-16'/>
             <h1 className='text-4xl font-bold text-white'>Edit Profile</h1>
           </div>
           <p className='text-gray-300'>Update your profile information</p>
         </div>

        {/* Main Card */}
        <div className='bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-8 shadow-2xl'>
          <div className='grid md:grid-cols-2 gap-8 items-start'>
            
            {/* Left Side - Form */}
            <div className='space-y-6'>
              <h3 className='text-2xl font-bold text-white mb-6'>Profile Details</h3>
              
              <form onSubmit={handleSubmit} className='space-y-6'>
                
                {/* Profile Image Upload */}
                <div className='space-y-3'>
                  <label className='block text-white font-medium'>Profile Picture</label>
                  <div className='flex items-center gap-4'>
                    <div className='relative'>
                      <img 
                        src={selectedImg ? URL.createObjectURL(selectedImg) : authUser.profilePic ? authUser.profilePic : assets.avatar_icon} 
                        alt="Profile" 
                        className={`w-20 h-20 rounded-full border-4 border-white/20 object-cover ${selectedImg ? 'ring-2 ring-purple-500' : ''}`}
                      />
                      {selectedImg && (
                        <div className='absolute -top-1 -right-1 bg-green-500 rounded-full w-6 h-6 flex items-center justify-center'>
                          <svg className='w-4 h-4 text-white' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                            <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M5 13l4 4L19 7' />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className='flex flex-col gap-2'>
                      <label className='flex items-center gap-2 px-4 py-2 bg-white/10 border border-white/20 rounded-lg cursor-pointer hover:bg-white/20 transition-all duration-200'>
                        <svg className='w-5 h-5 text-white' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                          <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12' />
                        </svg>
                        <span className='text-white text-sm'>Upload Image</span>
                        <input 
                          onChange={handleImageChange}
                          type="file" 
                          accept='.png,.jpg,.jpeg' 
                          className='hidden' 
                        />
                      </label>
                      
                      {/* Delete Profile Image Button - Only show if user has a profile image */}
                      {authUser.profilePic && (
                        <button 
                          type='button'
                          onClick={() => deleteProfileImage()}
                          className='flex items-center gap-2 px-4 py-2 bg-red-500/20 border border-red-500/30 rounded-lg cursor-pointer hover:bg-red-500/30 transition-all duration-200'
                        >
                          <svg className='w-5 h-5 text-white' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                            <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16' />
                          </svg>
                          <span className='text-white text-sm'>Remove Image</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Name Input */}
                <div className='space-y-2'>
                  <label className='block text-white font-medium'>Full Name</label>
                  <input 
                    onChange={(e) => setName(e.target.value)} 
                    value={name}
                    type="text" 
                    required 
                    placeholder='Enter your full name' 
                    className='w-full p-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200'
                  />
                </div>

                {/* Bio Input */}
                <div className='space-y-2'>
                  <label className='block text-white font-medium'>Bio</label>
                  <textarea 
                    onChange={(e) => setBio(e.target.value)} 
                    value={bio}
                    placeholder='Tell us about yourself...' 
                    required 
                    rows={4}
                    className='w-full p-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 resize-none'
                  />
                </div>

                {/* Submit Button */}
                <button 
                  type='submit'
                  disabled={isLoading}
                  className='w-full py-3 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-700 text-white rounded-lg font-semibold hover:from-blue-700 hover:via-purple-700 hover:to-blue-800 transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-transparent shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none'
                >
                  {isLoading ? (
                    <div className='flex items-center justify-center gap-2'>
                      <svg className='animate-spin h-5 w-5 text-white' xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24'>
                        <circle className='opacity-25' cx='12' cy='12' r='10' stroke='currentColor' strokeWidth='4'></circle>
                        <path className='opacity-75' fill='currentColor' d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'></path>
                      </svg>
                      <span>Saving...</span>
                    </div>
                  ) : (
                    <div className='flex items-center justify-center gap-2'>
                      <svg className='w-5 h-5' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                        <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M5 13l4 4L19 7' />
                      </svg>
                      <span>Save Changes</span>
                    </div>
                  )}
                </button>
                
                {/* Delete Profile Button */}
                <button 
                  type='button'
                  onClick={() => deleteProfile()}
                  className='w-full mt-4 py-3 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-lg font-semibold hover:from-red-700 hover:to-red-800 transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-transparent shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none'
                >
                  <div className='flex items-center justify-center gap-2'>
                    <svg className='w-5 h-5' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                      <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16' />
                    </svg>
                    <span>Delete Profile</span>
                  </div>
                </button>
              </form>
            </div>

            {/* Right Side - Preview */}
            <div className='flex flex-col items-center space-y-6'>
              <h3 className='text-xl font-bold text-white'>Profile Preview</h3>
              <div className='bg-white/10 backdrop-blur-lg border border-white/20 rounded-xl p-6 w-full max-w-sm'>
                <div className='text-center space-y-4'>
                  <img 
                    src={selectedImg ? URL.createObjectURL(selectedImg) : authUser.profilePic ? authUser.profilePic : assets.avatar_icon} 
                    alt="Profile Preview" 
                    className='w-24 h-24 rounded-full border-4 border-white/20 mx-auto object-cover'
                  />
                  <div>
                    <h4 className='text-xl font-bold text-white'>{name}</h4>
                    <p className='text-gray-300 text-sm mt-1'>{bio}</p>
                  </div>
                  <div className='flex items-center justify-center gap-2 text-green-400 text-sm'>
                    <div className='w-2 h-2 bg-green-400 rounded-full animate-pulse'></div>
                    <span>Online</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProfilePage
