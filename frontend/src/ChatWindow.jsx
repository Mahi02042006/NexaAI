import "./ChatWindow.css";
import Chat from "./Chat.jsx";
const response = await fetch(
    `${import.meta.env.VITE_API_URL}/api/chat`,
    {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            threadId,
            message
        })
    }
);

const data = await response.json();
function ChatWindow() {
    return ( 
        <div className="chatWindow">
            <div className="navbar">
                <span>NexaAI <i class="fa-regular fa-square-caret-down"></i></span>
                <div className="userIcon">
                    <span><i class="fa-solid fa-circle-user"></i></span></div>
            </div>
            <Chat></Chat>           
            <div className="chatInput">
                <div className="userInput">
                    <input placeholder="Ask Anything">
                    
                    </input>
                    <div id="submit"><i class="fa-solid fa-paper-plane"></i></div>
                </div>
                <p className="info ">
                    NexaAI can make mistakes. Check important  info. See Cookie Prefrences.
                </p>
            </div>
        </div>
    );
}

export default ChatWindow;