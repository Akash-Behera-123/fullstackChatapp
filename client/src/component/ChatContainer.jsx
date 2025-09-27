import React, { useEffect, useRef, useState, useContext } from 'react'
import assets from '../assets/assets'
import { formatMessageTime } from '../lib/utils'
import { ChatContext } from '../context/ChatContext'
import { AuthContext } from '../context/AuthContext'

const ChatContainer = ({ setShowRightSidebar, showRightSidebar }) => {
  const scrollEnd = useRef()
  const [message, setMessage] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const { messages, sendMessage, getMessages, selectedUser, setSelectedUser } = useContext(ChatContext)
  const { user } = useContext(AuthContext)
  
  useEffect(() => {
    if(scrollEnd.current){
      scrollEnd.current.scrollIntoView({behavior: 'smooth'})
    }
  }, [messages])
  
  useEffect(() => {
    if(selectedUser?._id) {
      getMessages(selectedUser._id)
    }
  }, [selectedUser])
  
  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setImageFile(file)
      const reader = new FileReader()
      reader.onload = () => {
        setImagePreview(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }
  
  const handleSendMessage = async () => {
    if ((!message.trim() && !imagePreview) || !selectedUser) return
    
    try {
      console.log('Sending message to:', selectedUser.fullName)
      const messageData = {
        text: message,
        image: imagePreview
      }
      console.log('Message data:', messageData)
      
      await sendMessage(messageData)
      console.log('Message sent successfully')
      setMessage('')
      setImageFile(null)
      setImagePreview(null)
    } catch (error) {
      console.error('Error sending message:', error)
    }
  }
  
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }  



  if (!selectedUser) {
    return (
      <div className="h-full flex items-center justify-center text-white/70 backdrop-blur-lg">
        <div className="text-center p-8">
          <img src={assets.chat_icon} alt="Chat" className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <h3 className="text-xl font-medium mb-2">Select a conversation</h3>
          <p className="text-sm">Choose a user from the sidebar to start chatting</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className='h-full overflow-scroll relative backdrop-blur-lg'>
                               {/* header */}
      <div className='flex items-center gap-3 py-3 mx-4 border-b border-stone-500'>
        <img src={selectedUser.profilePic || assets.avatar_icon} alt="" className='w-8 rounded-full' />
        <p className='flex-1 text-lg text-white flex items-center gap-2'>
          {selectedUser.fullName}
          <span className='w-2 h-2 rounded-full bg-green-500'></span>
        </p>
        <button 
          onClick={() => setShowRightSidebar(true)}
          className='md:hidden p-2 rounded-full hover:bg-white/10 transition-colors duration-200'
        >
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h8m-8-8h8m-8 4h8M3 16h.01M3 12h.01M3 8h.01M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </button>
        <img onClick={()=>setSelectedUser(null)} src={assets.arrow_icon} alt="" className='md:hidden max-w-7' />
        <img src={assets.help_icon} alt="" className='max-md:hidden max-w-5'/>
      </div>
                {/* chat AREA */}
                <div className='flex flex-col h-[calc(100%-120px)] overflow-y-scroll p-3 p-6'>
                  {messages.map((msg, index) => (
                    <div key={index} className={`flex items-end gap-2 justify-end ${msg.senderId !== user._id && 'flex-row-reverse'}`}>
                      {msg.image ? (
                        <img src={msg.image} alt="" className='max-w-[230px] border border-gray-700 rounded-lg overflow-hidden mb-8'/>
                      ) : (
                        <p className={`p-2 max-w-[200px] md:text-sm font-light rounded-lg mb-8 break-all bg-violet-500/3 text-white ${msg.senderId === user._id ? 'rounded-br-none' : 'rounded-bl-none'}`}>
                          {msg.text}
                        </p>
                      )}
                      <div className='text-center text-xs'>
                        <img 
                          src={msg.senderId === user._id ? user.profilePic || assets.avatar_icon : selectedUser.profilePic || assets.avatar_icon} 
                          alt="" 
                          className='w-7 rounded-full'
                        />
                        <p className='text-gray-500'>{formatMessageTime(msg.createdAt)}</p>
                      </div>
                    </div>
                  ))}
                  
                  {imagePreview && (
                    <div className="relative inline-block mb-4">
                      <img src={imagePreview} alt="Preview" className="max-w-[200px] rounded-lg border border-gray-700" />
                      <button 
                        onClick={() => {
                          setImagePreview(null);
                          setImageFile(null);
                        }}
                        className="absolute top-1 right-1 bg-black/50 rounded-full p-1"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}

                  <div ref={scrollEnd}></div>
                </div>
{/* bottom area */}
<div className='absolute bottom-0 left-0 right-0 flex items-center gap-4 p-4 bg-gradient-to-t from-black/20 to-transparent backdrop-blur-sm border-t border-white/10'>
  <div className='flex-1 flex items-center bg-white/5 backdrop-blur-md border border-white/10 px-4 py-2 rounded-2xl shadow-lg hover:bg-white/8 transition-all duration-300'>
    <input 
      type="text" 
      placeholder='Type your message...'
      value={message}
      onChange={(e) => setMessage(e.target.value)}
      onKeyDown={handleKeyDown}
      className='flex-1 text-sm p-2 border-none rounded-lg outline-none text-white placeholder-gray-400 bg-transparent'
    />
    <div className='flex items-center gap-2'>
      <input 
        type="file" 
        id="image" 
        accept="image/png, image/jpeg" 
        hidden 
        onChange={handleImageChange}
      />
      <label htmlFor="image" className='cursor-pointer p-1 rounded-full hover:bg-white/10 transition-colors duration-200'>
        <img src={assets.gallery_icon} alt="" className="w-5 opacity-70 hover:opacity-100 transition-opacity duration-200"/>
      </label>
    </div>
  </div>
  <button 
    onClick={handleSendMessage}
    className='p-3 bg-gradient-to-r from-blue-500/20 to-purple-500/20 backdrop-blur-md border border-white/10 rounded-full hover:from-blue-500/30 hover:to-purple-500/30 transition-all duration-300 shadow-lg hover:shadow-xl'
  >
    <img src={assets.send_button} alt="" className='w-5 opacity-80 hover:opacity-100 transition-opacity duration-200' />
  </button>
</div>


    </div>
  )
}

export default ChatContainer
