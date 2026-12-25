import "./ChatWindow.css";
import Chat from "./Chat.jsx";

function ChatWindow() {
    return ( 
        <div className="chatWindow">
            <div className="navbar">
                <span>NexaAI</span>
            </div>
            <Chat></Chat>           
            <div className="chatInput">

            </div>
        </div>
    );
}

export default ChatWindow;