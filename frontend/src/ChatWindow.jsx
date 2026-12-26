import "./ChatWindow.css";
import Chat from "./Chat.jsx";
import { useContext, useState } from "react";
import MyContext from "./MyContext.jsx";

function ChatWindow() {
    const { currThreadId, setCurrThreadId, prompt, setPrompt, reply, setReply } = useContext(MyContext);
    const [message, setMessage] = useState("");

    const getReply = async () => {
        if (!message.trim()) return;
        try {
            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/api/chat`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        threadId: currThreadId,
                        message: prompt
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to get response");
            }

            console.log(data);
            setMessage("");

        } catch (err) {
            console.error("Error fetching reply:", err);
        }
    };

    return (
        <div className="chatWindow">

            <div className="navbar">
                <span>
                    NexaAI{" "}
                    <i className="fa-regular fa-square-caret-down"></i>
                </span>

                <div className="userIcon">
                    <span>
                        <i className="fa-solid fa-circle-user"></i>
                    </span>
                </div>
            </div>

            <Chat />

            <div className="chatInput">
                <div className="userInput">

                    <textarea
                        placeholder="Ask Anything"
                        value={message}
                        rows={1}
                        onChange={(e) => setMessage(e.target.value)}
                        onInput={(e) => {
                            e.target.style.height = "auto";
                            e.target.style.height = `${e.target.scrollHeight}px`;
                        }}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                getReply();
                            }
                        }}
                    />

                    <button id="submit" type="button" onClick={getReply}>
                        <i className="fa-solid fa-paper-plane"></i>
                    </button>

                </div>

                <p className="info">
                    NexaAI can make mistakes. Check important info.
                    See Cookie Preferences.
                </p>
            </div>
        </div>
    );
}

export default ChatWindow;