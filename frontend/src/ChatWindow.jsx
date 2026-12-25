import "./ChatWindow.css";
import Chat from "./Chat.jsx";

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

            </div>
        </div>
    );
}

export default ChatWindow;