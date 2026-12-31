import './App.css';
import Sidebar from './Sidebar.jsx';
import ChatWindow from './ChatWindow.jsx';
import MyContext from './MyContext.jsx';
import { useState } from "react";
import { v4 as uuidv4 } from "uuid";


function App() {
  const [currThreadId, setCurrThreadId] = useState(() => uuidv4());
  const [prompt, setPrompt] = useState("");
  const [reply, setReply] = useState(null);
  const [prevChats, setPrevChats] = useState([]);
  const [newChat, setNewChat] = useState(true);
  const [allThreads, setAllThreads] = useState([]);
  const [loading, setLoading] = useState(false);
  const providerValues = {
    prompt, setPrompt,
    reply, setReply,
    currThreadId,setCurrThreadId,
    newChat, setNewChat,
    prevChats, setPrevChats,
    allThreads, setAllThreads,
    loading, setLoading,
  }; //passing down values from here  
  return (
    <div className='app'>
      <MyContext.Provider value={providerValues}>
        <Sidebar/>
        <ChatWindow/>
      </MyContext.Provider>
    </div>
  )
}

export default App
