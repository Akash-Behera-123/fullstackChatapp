import dotenv from 'dotenv';
import cloudinary from 'cloudinary';

// Load environment variables
dotenv.config();

// Configure Cloudinary
cloudinary.v2.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Test function
async function testCloudinaryConnection() {
  console.log('Testing Cloudinary connection...');
  console.log('Environment variables:');
  console.log('CLOUDINARY_CLOUD_NAME:', process.env.CLOUDINARY_CLOUD_NAME ? '✓ Set' : '✗ Not set');
  console.log('CLOUDINARY_API_KEY:', process.env.CLOUDINARY_API_KEY ? '✓ Set' : '✗ Not set');
  console.log('CLOUDINARY_API_SECRET:', process.env.CLOUDINARY_API_SECRET ? '✓ Set' : '✗ Not set');
  
  try {
    // Test ping
    console.log('\nTesting ping...');
    const pingResult = await cloudinary.v2.api.ping();
    console.log('Ping successful:', pingResult);
    
    // Test upload
    console.log('\nTesting upload...');
    const uploadResult = await cloudinary.v2.uploader.upload(
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
      {
        folder: 'test',
        public_id: 'test-pixel',
      }
    );
    console.log('Upload successful:', uploadResult.secure_url);
    
    console.log('\nAll tests passed! Cloudinary is configured correctly.');
  } catch (error) {
    console.error('\nCloudinary test failed:');
    console.error('Error message:', error.message);
    console.error('Error details:', error);
  }
}

// Run the test
testCloudinaryConnection();