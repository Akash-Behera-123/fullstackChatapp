import { createContext,useState,useContext, useEffect}from "react";
import { AuthContext } from "./AuthContext.jsx";
import toast from "react-hot-toast";

export const ChatContext = createContext();

export const ChatProvider = ({children})=>{

    const [messages,setMessages] = useState([]);
    const [users,setUsers] = useState([]);
    const [selectedUser,setSelectedUser] = useState(null);
    const [unseenMessages,setUnseenMessages] = useState({});
    const [onlineUsers,setOnlineUsers] = useState([]);

    const {socket,axios} = useContext(AuthContext);

    //function to get all users for sidebar

    const getUsers = async ()=>{
        try {
            console.log('Fetching users from API...');
            const {data} = await axios.get('/api/message/users');
           if(data.success){
            console.log('Users fetched successfully:', data.users);
            setUsers(data.users);
            setUnseenMessages(data.unseenMessages);
           } else {
            console.log('Failed to fetch users:', data.message);
           }
        } catch (error) {
           console.error('Error fetching users:', error);
           toast.error(error.message);
        }
    }

    //function to get messages for selected users

    const getMessages = async (userId)=>{
        try {
            const {data} = await axios.get(`/api/message/${userId}`);
           if(data.success){
            setMessages(data.messages);
           }
        } catch (error) {
           toast.error(error.message);
        }
    }
    //function to send message to selected user
    const sendMessage = async (messageData)=>{
        try {
            console.log('ChatContext sendMessage called with:', messageData);
            
            if (!selectedUser || !selectedUser._id) {
                console.error('No selected user or user ID');
                toast.error("No user selected to send message");
                return;
            }
            
            console.log('Sending to user ID:', selectedUser._id);
            const {data} = await axios.post(`/api/message/send/${selectedUser._id}`,messageData);
            console.log('Server response:', data);
            
            if(data.success){
                console.log('Message sent successfully, updating messages state');
                setMessages((prevMessages)=>[...prevMessages,data.newMessage]);
            }else{
                console.error('Server returned error:', data.message);
                toast.error(data.message);
            }
        } catch (error) {
            console.error("Error sending message:", error);
            toast.error(error.response?.data?.message || error.message || "Failed to send message");
        }
    }
    //function to subscribe to messages for selected user
    const subscribeToMessages = ()=>{
        if(!socket) return ;
        socket.on("newMessage",(newMessage)=>{
            if(selectedUser && newMessage.sender._id === selectedUser._id){
                newMessage.isSeen = true;
                setMessages((prevMessages)=>[...prevMessages,newMessage]);
                axios.put(`/api/message/mark/${newMessage._id}`);
            }else{
                setUnseenMessages((prevUnseenMessages)=>({
                       ...prevUnseenMessages,[newMessage.senderId] : prevUnseenMessages[newMessage.senderId]? prevUnseenMessages[newMessage.senderId]+1 : 1
                }))
            }
        })
    }
    // function to unsubscribe from messages
    const unsubscribeFromMessages =()=>{
        if(socket) socket.off("newMessage");
    }
    // Listen for online users updates
    useEffect(() => {
        if (!socket) return;
        
        socket.on("getOnlineUsers", (users) => {
            console.log("Online users updated:", users);
            setOnlineUsers(users);
        });
        
        return () => {
            if (socket) socket.off("getOnlineUsers");
        };
    }, [socket]);
    
    useEffect(()=>{
       subscribeToMessages();
       return ()=>unsubscribeFromMessages();
    },[socket,selectedUser])

    const value ={
        messages, users, selectedUser, getUsers, setMessages, sendMessage, setSelectedUser, unseenMessages, setUnseenMessages, onlineUsers
    }
      return (
        <ChatContext.Provider value={value}>
            {children}
        </ChatContext.Provider>
      )
}