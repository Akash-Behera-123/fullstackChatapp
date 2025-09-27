import React, { useState, useContext, useEffect } from 'react'
import Sidebar from '../component/Sidebar'
import ChatContainer from '../component/ChatContainer'
import RightSidebar from '../component/RightSidebar'
import { ChatContext } from '../context/ChatContext'

const HomePage = () => {
    const { selectedUser, setSelectedUser } = useContext(ChatContext)
    const [showRightSidebar, setShowRightSidebar] = useState(false)
    
    useEffect(() => {
      // Ensure chat container is visible when a user is selected on mobile
      if (selectedUser) {
        const chatContainer = document.getElementById('chat-container');
        if (chatContainer) {
          chatContainer.style.display = 'grid';
        }
      }
    }, [selectedUser]);
    
  return (
    <div className='border w-full h-screen sm:px-[15%] sm:py-[5%]'>
        <div className={`backdrop-blur-xl border-2 border-gray-600 rounded-2xl 
        overflow-hidden h-[100%] grid grid-cols-1 relative ${selectedUser ? 'md:grid-cols-[1fr_1.5fr_1fr] xl:grid-cols-[1fr_1.5fr_1fr]' :'md:grid-cols-[1fr_1fr]'}`} id="chat-container">
            <Sidebar />
            <div className="chat-container-wrapper" style={{display: selectedUser ? 'block' : 'none', visibility: showRightSidebar ? 'hidden' : 'visible', zIndex: 10}}>
              <ChatContainer setShowRightSidebar={setShowRightSidebar} showRightSidebar={showRightSidebar} />
            </div>
            {selectedUser && (
              <div className="right-sidebar-wrapper" style={{display: showRightSidebar ? 'block' : 'none', zIndex: 20}}>
                <RightSidebar setShowRightSidebar={setShowRightSidebar} />
              </div>
            )}
        </div>
    </div>
  )
}

export default HomePage
