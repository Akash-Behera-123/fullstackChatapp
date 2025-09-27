import React, { useContext, useState } from 'react'
import assets from '../assets/assets'
import { AuthContext } from '../context/AuthContext.jsx'
import toast from 'react-hot-toast'

const LoginPage = () => {
  const {login} = useContext(AuthContext);
  const [currState, setCurrState] = useState("Sign up")
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [bio, setBio] = useState("")
  const [isDataSubmitted,setIsDataSubmitted] = useState(false);

  

  const onSubmitHandler = async (event) => {
     event.preventDefault();

     // For signup, first collect name and email, then bio
     if(currState === 'Sign up' && !isDataSubmitted){
      // Validate first step of signup
      if(!fullName || !email || !password) {
        toast.error("Please fill all required fields");
        return;
      }
      setIsDataSubmitted(true);
      return;
     }
     
     // Handle login/signup
     try {
       const credentials = currState === "Sign up" 
         ? { fullName, email, password, bio } 
         : { email, password };
       
       // Validate all fields before submission
       if(currState === "Sign up" && (!fullName || !email || !password || !bio)) {
         toast.error("Please fill all required fields");
         return;
       }
       
       if(currState === "Login" && (!email || !password)) {
         toast.error("Please enter email and password");
         return;
       }
       
       console.log("Submitting credentials:", credentials);
       const state = currState === "Sign up" ? "signup" : "login";
       await login(state, credentials);
     } catch (error) {
       console.error("Form submission error:", error);
     }
  }
  return (
    <div className='min-h-screen bg-center flex items-center justify-center gap-8 sm:justify-evenly max-sm:flex-col backdrop-blur-2xl'>
              {/* left */}
              <img src={assets.logo_big} alt="" className='w-[min(30vw,250px)]'/>

              {/* right */}
              <form onSubmit={onSubmitHandler} className='border-2 bg-white/8 text-white border-gray-500 p-6 flex flex-col gap-6 rounded-lg shadow-lg'>
              <h2 className='font-medium text-2xl flex justify-between items-center'>
                {currState}
                {isDataSubmitted && <img onClick={()=>setIsDataSubmitted(false)} src={assets.arrow_icon} alt='' className='w-5 cursor-pointer'/>}
                </h2>
                {currState === "Sign up" && !isDataSubmitted && (
                  <input onChange={(e)=>setFullName(e.target.value)} value={fullName}
                   type='text'  className='p-3 bg-white/30 border border-white/40 rounded-lg text-white placeholder-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all' placeholder='Full Name' required/> 
                )}

                {!isDataSubmitted && (
                  <>
                   <input onChange={(e)=>setEmail(e.target.value)} value={email}
                   type="email" placeholder='Email Address' required className='p-3 bg-white/30 border border-white/40 rounded-lg text-white placeholder-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all'/>
                     <input onChange={(e)=>setPassword(e.target.value)} value={password}
                   type="password" placeholder='Password' required className='p-3 bg-white/30 border border-white/40 rounded-lg text-white placeholder-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all'/>

                  </>
                )}    
                {  currState === "Sign up" && isDataSubmitted && (
                    <textarea onChange={(e)=>setBio(e.target.value)} value={bio}
                     rows={4} className='p-3 bg-white/30 border border-white/40 rounded-lg text-white placeholder-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all resize-none' placeholder='Tell us about yourself...'required></textarea>
                  )
                }   

                <button type='submit' className='py-3 bg-gradient-to-r from-pink-500 via-red-500 to-yellow-500 text-white rounded-lg font-semibold hover:from-pink-600 hover:via-red-600 hover:to-yellow-600 transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:ring-offset-2 focus:ring-offset-transparent shadow-lg'>
                  {currState === "Sign up" ? "Create Account": "Login Now"}
                  </button>   
               
                 <div className='flex items-center gap-2 text-sm text-gray-500'>
                  <input type="checkbox"  />
                  <p>Agree to the terms and conditions</p>
                 </div>

                 <div className='flex flex-col gap-2'>
                  {currState === "Sign up" ? (
                    <p className='text-sm text-gray-600'>
                      Already have an account?{" "}
                      <span
                        onClick={() => {
                          setCurrState("Login");
                          setIsDataSubmitted(false);
                        }}
                        className='font-medium text-violet-500 cursor-pointer'
                      >
                        Login here
                      </span>
                    </p>
                  ) : (
                    <p className='text-sm text-gray-600'>
                      Create an account?{" "}
                      <span
                        onClick={() => {
                          setCurrState("Sign up");
                        }}
                        className='font-medium text-violet-500 cursor-pointer'
                      >
                        Click here
                      </span>
                    </p>
                  )}
                 </div>
               
              </form>
    </div>
  )
}


export default LoginPage
