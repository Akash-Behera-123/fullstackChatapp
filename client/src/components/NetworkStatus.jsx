import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';

const NetworkStatus = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showOfflineBanner, setShowOfflineBanner] = useState(false);

  useEffect(() => {
    // Update online status
    const handleOnline = () => {
      setIsOnline(true);
      setShowOfflineBanner(false);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowOfflineBanner(true);
      toast.error('You are offline. Some features may not work properly.');
    };

    // Add event listeners
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Clean up
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Don't render anything if online
  if (isOnline && !showOfflineBanner) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-red-500 text-white p-2 text-center z-50">
      <p className="flex items-center justify-center">
        <span className="inline-block w-3 h-3 bg-white rounded-full mr-2 animate-pulse"></span>
        You are currently offline. Profile updates will be saved locally and uploaded when you reconnect.
        <button 
          onClick={() => setShowOfflineBanner(false)}
          className="ml-4 bg-white text-red-500 px-2 py-1 rounded text-xs font-bold"
        >
          Dismiss
        </button>
      </p>
    </div>
  );
};

export default NetworkStatus;