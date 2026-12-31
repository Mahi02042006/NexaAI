import "./ChatWindow.css";
import Chat from "./Chat.jsx";
import { useContext, useState, useRef, useEffect } from "react";
import MyContext from "./MyContext.jsx";
import { BeatLoader } from "react-spinners";

function ChatWindow() {

    const {
        currThreadId,
        setCurrThreadId,
        prompt,
        setPrompt,
        reply,
        setReply,
        prevChats,
        setPrevChats,
        newChat,
        setNewChat
    } = useContext(MyContext);


    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const textareaRef = useRef(null);
    const [isOpen, setIsOpen] = useState(false);
    const { loading, setLoading } = useContext(MyContext);

    const getReply = async () => {

        if (!message.trim() || loading) return;

        if (!currThreadId) {
            setError("Thread ID is missing.");
            return;
        }

        if (!import.meta.env.VITE_API_URL) {
            setError("Backend API URL is not configured.");
            return;
        }

        setLoading(true);
        setError("");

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
                        message: message.trim()
                    })
                }
            );

            const rawResponse = await response.text();

            console.log("Status:", response.status);
            console.log("URL:", response.url);
            console.log("Raw response:", rawResponse);

            const data = rawResponse
                ? JSON.parse(rawResponse)
                : null;

            if (!response.ok || !data) {
                throw new Error(
                    data?.error || "Failed to get response"
                );
            }

            if (typeof data.reply !== "string") {
                throw new Error("Invalid AI response.");
            }

            // Update Context
            // Update Context
            setPrompt(message.trim());
            setReply(data.reply);

            // Add messages to chat history
            setPrevChats(prev => [
                ...prev,
                {
                    role: "user",
                    content: message.trim()
                },
                {
                    role: "assistant",
                    content: data.reply
                }
            ]);

            setNewChat(false);

            // Clear textarea
            setMessage("");

            // Reset textarea height
            if (textareaRef.current) {
                textareaRef.current.style.height = "auto";
            }

        } catch (err) {

            console.error("Error fetching reply:", err);
            setError(
                err.message || "Something went wrong. Try again."
            );

        } finally {

            setLoading(false);

        }
    };

    const regenerateReply = async () => {

        if (loading || !currThreadId) return;

        setLoading(true);
        setError("");

        try {

            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/api/chat/regenerate`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        threadId: currThreadId
                    })
                }
            );

            const rawResponse = await response.text();

            console.log("Regenerate Status:", response.status);
            console.log("Regenerate URL:", response.url);
            console.log("Regenerate Response:", rawResponse);

            if (
                !response.headers
                    .get("content-type")
                    ?.includes("application/json")
            ) {
                throw new Error(
                    `Backend returned a non-JSON response (${response.status}). Check the API route.`
                );
            }

            const data = JSON.parse(rawResponse);

            if (!response.ok) {
                throw new Error(
                    data.error || "Failed to regenerate response."
                );
            }

            if (
                typeof data.reply !== "string" ||
                !Array.isArray(data.thread?.messages)
            ) {
                throw new Error("Invalid AI response.");
            }

            setPrevChats(data.thread.messages);
            setReply(data.reply);

        } catch (err) {

            console.error("Regeneration Error:", err);
            setError(err.message);

        } finally {

            setLoading(false);

        }
    };

    const editMessage = async (messageIndex, editedMessage) => {

        if (loading || !editedMessage.trim()) {
            return false;
        }

        setLoading(true);
        setError("");

        try {

            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/api/chat/edit`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        threadId: currThreadId,
                        messageIndex,
                        message: editedMessage.trim()
                    })
                }
            );

            const rawResponse = await response.text();

            console.log("Edit Status:", response.status);
            console.log("Edit URL:", response.url);

            if (
                !response.headers
                    .get("content-type")
                    ?.includes("application/json")
            ) {
                throw new Error(
                    `Backend returned a non-JSON response (${response.status}).`
                );
            }

            const data = JSON.parse(rawResponse);

            if (!response.ok) {
                throw new Error(
                    data.error || "Failed to edit message."
                );
            }

            if (
                typeof data.reply !== "string" ||
                !Array.isArray(data.thread?.messages)
            ) {
                throw new Error("Invalid AI response.");
            }

            setPrevChats(data.thread.messages);
            setPrompt(editedMessage.trim());
            setReply(data.reply);

            return true;

        } catch (err) {

            console.error("Edit Message Error:", err);
            setError(err.message);

            return false;

        } finally {

            setLoading(false);

        }
    };

    // append new chat to prev chats
    // useEffect(() => {
    //     if (prompt && reply) {
    //         setPrevChats(prevChats => {
    //             [...prevChats, {
    //                 role: "user",
    //                 content: prompt
    //             }, {
    //                 role: "assistant",
    //                 content: reply
    //             }]
    //         });
    //     }
    //     setPrompt("");
    // }, [reply]);



    return (
        <div className="chatWindow">

            {/* Navbar */}

            <div className="navbar">
                <span>
                    NexaAI{" "}
                    <i className="fa-regular fa-square-caret-down"></i>
                </span>

                <div className="userIcon" onClick={() => setIsOpen(!isOpen)}>
                    <span>
                        <i className="fa-solid fa-circle-user"></i>
                    </span>
                </div>
            </div>
            {
                isOpen &&
                <div className="dropDown">
                    <div className="dropDownItem"><i className="fa-solid fa-circle-up"></i> Upgrade Plan</div>
                    <div className="dropDownItem"><i className="fa-solid fa-sliders"></i> Settings</div>
                    <div className="dropDownItem"><i className="fa-solid fa-arrow-right-from-bracket"></i> Log Out</div>
                </div>
            }
            {/* Chat messages */}

            <Chat
                regenerateReply={regenerateReply}
                editMessage={editMessage}
            />
            <BeatLoader
                color="#ffffff"
                size={8}
                margin={1}
                speedMultiplier={0.9}
                loading={loading}
            />
            {/* Chat input */}

            <div className="chatInput">

                {/* Error message */}

                {error && (
                    <p style={{
                        color: "#f87171",
                        fontSize: "14px"
                    }}>
                        {error}
                    </p>
                )}

                <div className="userInput">

                    <textarea
                        ref={textareaRef}
                        placeholder="Ask Anything"
                        value={message}
                        rows={1}
                        disabled={loading}

                        onChange={(e) => {
                            setMessage(e.target.value);
                        }}

                        onInput={(e) => {
                            e.target.style.height = "auto";
                            e.target.style.height =
                                `${e.target.scrollHeight}px`;
                        }}

                        onKeyDown={(e) => {
                            if (
                                e.key === "Enter" &&
                                !e.shiftKey
                            ) {
                                e.preventDefault();
                                getReply();
                            }
                        }}
                    />

                    <button
                        id="submit"
                        type="button"
                        onClick={getReply}
                        disabled={loading || !message.trim()}
                        aria-label="Send message"
                    >
                        {loading ? (
                            <i className="fa-solid fa-spinner fa-spin"></i>
                        ) : (
                            <i className="fa-solid fa-paper-plane"></i>
                        )}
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