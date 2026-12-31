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
    const [selectedImage, setSelectedImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);

    const fileInputRef = useRef(null);
    const getReply = async () => {

        if (
            loading ||
            isListening ||
            (!message.trim() && !selectedImage)
        ) {
            return;
        }

        if (!currThreadId) {
            setError("Thread ID is missing.");
            return;
        }

        setLoading(true);
        setError("");

        const userMessage =
            message.trim() ||
            (
                selectedImage?.type === "application/pdf"
                    ? "Summarize and explain this PDF document."
                    : "Describe and analyze this image."
            );

        try {

            const options = {
                method: "POST"
            };

            if (selectedImage) {

                // Image + text request
                const formData = new FormData();

                formData.append("threadId", currThreadId);
                formData.append("message", userMessage);
                formData.append("image", selectedImage);

                options.body = formData;

            } else {

                // Normal text request
                options.headers = {
                    "Content-Type": "application/json"
                };

                options.body = JSON.stringify({
                    threadId: currThreadId,
                    message: userMessage
                });

            }

            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/api/chat`,
                options
            );

            const rawResponse = await response.text();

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
                    data.error || "Failed to get response."
                );
            }

            if (
                typeof data.reply !== "string" ||
                !Array.isArray(data.thread?.messages)
            ) {
                throw new Error("Invalid AI response.");
            }

            setPrompt(userMessage);
            setReply(data.reply);
            setPrevChats(data.thread.messages);
            setNewChat(false);

            setMessage("");
            removeImage();

            if (textareaRef.current) {
                textareaRef.current.style.height = "auto";
            }

        } catch (err) {

            console.error("Chat Error:", err);
            setError(err.message);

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

    const handleImageSelect = (e) => {

        const file = e.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "application/pdf"
        ];

        if (!allowedTypes.includes(file.type)) {

            setError("File must be smaller than 4 MB.");
            e.target.value = "";
            return;

        }

        if (file.size > 4 * 1024 * 1024) {

            setError("Image must be smaller than 4 MB.");
            e.target.value = "";
            return;

        }

        setError("");
        setSelectedImage(file);

        e.target.value = "";

    };

    useEffect(() => {

        if (!selectedImage) {

            setImagePreview(null);
            return;

        }

        const previewUrl = URL.createObjectURL(selectedImage);

        setImagePreview(previewUrl);

        return () => URL.revokeObjectURL(previewUrl);

    }, [selectedImage]);
    const removeImage = () => {

        setSelectedImage(null);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }

    };
    useEffect(() => {
        setSelectedImage(null);
    }, [currThreadId]);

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

                {imagePreview && selectedImage && (

                    <div className="attachmentPreview">

                        {selectedImage.type === "application/pdf" ? (

                            <div className="pdfPreview">

                                <div className="pdfIcon">
                                    <i className="fa-solid fa-file-pdf"></i>
                                </div>

                                <div className="pdfDetails">

                                    <span className="pdfName">
                                        {selectedImage.name}
                                    </span>

                                    <span className="pdfSize">
                                        PDF · {(selectedImage.size / 1024).toFixed(1)} KB
                                    </span>

                                </div>

                            </div>

                        ) : (

                            <img
                                src={imagePreview}
                                alt="Selected attachment"
                            />

                        )}

                        <button
                            type="button"
                            className="removeImageBtn"
                            onClick={removeImage}
                            disabled={loading}
                            aria-label="Remove attachment"
                        >
                            <i className="fa-solid fa-xmark"></i>
                        </button>

                    </div>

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
                    <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        onChange={handleImageSelect}
                        hidden
                    />
                    <button
                        type="button"
                        className="attachBtn"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={loading || isListening}
                        title="Attach image"
                        aria-label="Attach image"
                    >
                        <i className="fa-solid fa-paperclip"></i>
                    </button>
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
                        disabled={loading || isListening || (!message.trim() && !selectedImage)}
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