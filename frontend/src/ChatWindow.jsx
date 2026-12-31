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
    const [isListening, setIsListening] = useState(false);
    const recognitionRef = useRef(null);
    const getReply = async () => {

        if (!message.trim() || loading || isListening) return;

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
    useEffect(() => {

        setIsListening(false);

        return () => {

            const recognition = recognitionRef.current;

            if (recognition) {

                recognition.onstart = null;
                recognition.onresult = null;
                recognition.onerror = null;
                recognition.onend = null;

                recognition.abort();
                recognitionRef.current = null;

            }

        };

    }, [currThreadId]);
    useEffect(() => {

        if (textareaRef.current) {

            textareaRef.current.style.height = "auto";

            textareaRef.current.style.height =
                `${textareaRef.current.scrollHeight}px`;

        }

    }, [message]);
    const toggleVoiceInput = () => {

        // Stop recording if already listening
        if (recognitionRef.current) {
            recognitionRef.current.stop();
            return;
        }

        if (loading) return;

        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            setError(
                "Voice input is not supported in this browser."
            );
            return;
        }

        setError("");

        const recognition = new SpeechRecognition();

        recognition.lang = "en-IN";
        recognition.continuous = true;
        recognition.interimResults = true;

        recognitionRef.current = recognition;

        // Preserve any previously typed text
        const existingMessage = message.trimEnd();

        recognition.onstart = () => {

            setIsListening(true);

        };

        recognition.onresult = (event) => {

            let transcript = "";

            for (let i = 0; i < event.results.length; i++) {

                transcript += event.results[i][0].transcript;

            }

            setMessage(
                [existingMessage, transcript.trim()]
                    .filter(Boolean)
                    .join(" ")
            );

        };

        recognition.onerror = (event) => {

            console.error("Speech recognition error:", event.error);

            if (event.error === "not-allowed") {

                setError("Please allow microphone access.");

            } else if (event.error === "no-speech") {

                setError("No speech detected. Please try again.");

            } else if (event.error !== "aborted") {

                setError("Voice recognition failed. Please try again.");

            }

            setIsListening(false);

        };

        recognition.onend = () => {

            setIsListening(false);

            if (recognitionRef.current === recognition) {
                recognitionRef.current = null;
            }

        };

        try {

            setIsListening(true);
            recognition.start();

        } catch (err) {

            console.error(err);
            recognitionRef.current = null;
            setIsListening(false);
            setError("Unable to start voice input.");

        }

    };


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
                {isListening && (
                    <div className="voiceStatus">
                        <span className="recordingDot"></span>
                        Listening...
                    </div>
                )}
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
                        disabled={loading || isListening}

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
                        type="button"
                        className={`micBtn ${isListening ? "listening" : ""}`}
                        onClick={toggleVoiceInput}
                        disabled={loading}
                        title={isListening ? "Stop listening" : "Voice input"}
                        aria-label={isListening ? "Stop listening" : "Voice input"}
                        aria-pressed={isListening}
                    >
                        <i className={
                            isListening
                                ? "fa-solid fa-stop"
                                : "fa-solid fa-microphone"
                        }></i>
                    </button>
                    <button
                        id="submit"
                        type="button"
                        onClick={getReply}
                        disabled={loading || isListening || !message.trim()}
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