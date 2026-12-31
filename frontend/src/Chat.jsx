import "./Chat.css";
import { useContext, useState, useEffect, useRef } from "react";
import MyContext from "./MyContext.jsx";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";

// Copy Button Component
function CopyButton({ getText, label = "Copy" }) {

    const [copied, setCopied] = useState(false);
    const timer = useRef(null);

    useEffect(() => {
        return () => clearTimeout(timer.current);
    }, []);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(getText());

            setCopied(true);

            clearTimeout(timer.current);

            timer.current = setTimeout(() => {
                setCopied(false);
            }, 2000);

        } catch (err) {
            console.error("Failed to copy:", err);
        }
    };

    return (
        <button
            type="button"
            className="copyBtn"
            onClick={handleCopy}
            title={copied ? "Copied!" : label}
            aria-label={copied ? "Copied!" : label}
        >
            <i className={
                copied
                    ? "fa-solid fa-check"
                    : "fa-regular fa-copy"
            }></i>

            {copied ? "Copied!" : label}
        </button>
    );
}

// Code Block Component
function CodeBlock({ children }) {

    const codeRef = useRef(null);

    return (
        <div className="codeBlock">

            <div className="codeHeader">
                <span>Code</span>

                <CopyButton
                    getText={() =>
                        codeRef.current?.textContent || ""
                    }
                    label="Copy code"
                />
            </div>

            <pre ref={codeRef}>
                {children}
            </pre>

        </div>
    );
}

// Main Chat Component
function Chat({ regenerateReply, editMessage }) {

    const {
        newChat,
        prevChats,
        reply,
        loading,
        currThreadId
    } = useContext(MyContext);
    const chatsRef = useRef(null);
    const [latestReply, setLatestReply] = useState("");
    const [editingIndex, setEditingIndex] = useState(null);
    const [editedMessage, setEditedMessage] = useState("");

    useEffect(() => {
        setEditingIndex(null);
        setEditedMessage("");
    }, [currThreadId]);

    useEffect(() => {

        if (chatsRef.current) {

            chatsRef.current.scrollTop =
                chatsRef.current.scrollHeight;

        }

    }, [prevChats, latestReply, loading]);
    useEffect(() => {

        if (reply === null) {
            setLatestReply(null);
            return;
        }

        if (!prevChats?.length || typeof reply !== "string") {
            setLatestReply("");
            return;
        }

        setLatestReply("");

        // Preserve spaces and Markdown line breaks
        const content = reply.match(/\S+\s*|\s+/g) || [];

        let idx = 0;

        const interval = setInterval(() => {

            idx++;

            setLatestReply(
                content.slice(0, idx).join("")
            );

            if (idx >= content.length) {
                clearInterval(interval);
            }

        }, 40);

        return () => clearInterval(interval);

    }, [prevChats, reply]);
    const startEditing = (idx, content) => {

        setEditingIndex(idx);
        setEditedMessage(content);

    };

    const cancelEditing = () => {

        setEditingIndex(null);
        setEditedMessage("");

    };

    const saveEditedMessage = async () => {

        if (
            editingIndex === null ||
            !editedMessage.trim() ||
            loading
        ) {
            return;
        }

        const success = await editMessage(
            editingIndex,
            editedMessage
        );

        if (success) {
            cancelEditing();
        }

    };

    return (
        <>
            {newChat && <h1>Start a New Chat</h1>}

            <div className="chats"  ref={chatsRef}>

                {prevChats?.map((chat, idx) => {

                    const isLatestReply =
                        idx === prevChats.length - 1 &&
                        chat.role === "assistant" &&
                        typeof reply === "string" &&
                        chat.content === reply;

                    return (
                        <div
                            className={
                                chat.role === "user"
                                    ? "userDiv"
                                    : "gptDiv"
                            }
                            key={chat._id || idx}
                        >

                            {chat.role === "user" ? (

                                // User Message
                                <div className="userMessageWrapper">

                                    {editingIndex === idx ? (

                                        <div className="editMessageBox">

                                            <textarea
                                                className="editTextarea"
                                                value={editedMessage}
                                                onChange={(e) =>
                                                    setEditedMessage(e.target.value)
                                                }
                                                disabled={loading}
                                                rows={3}
                                                autoFocus
                                            />

                                            <div className="editActions">

                                                <button
                                                    type="button"
                                                    className="cancelEditBtn"
                                                    onClick={cancelEditing}
                                                    disabled={loading}
                                                >
                                                    Cancel
                                                </button>

                                                <button
                                                    type="button"
                                                    className="saveEditBtn"
                                                    onClick={saveEditedMessage}
                                                    disabled={
                                                        loading || !editedMessage.trim()
                                                    }
                                                >
                                                    {loading ? "Generating..." : "Send"}
                                                </button>

                                            </div>

                                        </div>

                                    ) : (

                                        <>
                                            {chat.imageName && (

                                                <div className="chatAttachment">

                                                    <i className={
                                                        chat.attachmentType === "application/pdf"
                                                            ? "fa-solid fa-file-pdf"
                                                            : "fa-regular fa-image"
                                                    }></i>

                                                    <span>{chat.imageName}</span>

                                                </div>

                                            )}
                                            <p className="userMessage">
                                                {chat.content}
                                            </p>

                                            {idx === prevChats.length - 2 &&
                                                prevChats[idx + 1]?.role === "assistant" && (

                                                    <button
                                                        type="button"
                                                        className="editMsgBtn"
                                                        title="Edit message"
                                                        aria-label="Edit message"
                                                        disabled={loading}
                                                        onClick={() =>
                                                            startEditing(idx, chat.content)
                                                        }
                                                    >
                                                        <i className="fa-solid fa-pencil"></i>
                                                    </button>

                                                )}
                                        </>

                                    )}

                                </div>

                            ) : (

                                // Nexa Response
                                <div className="gptMessage">

                                    <ReactMarkdown
                                        rehypePlugins={[rehypeHighlight]}
                                        components={{
                                            pre: CodeBlock
                                        }}
                                    >
                                        {
                                            isLatestReply
                                                ? latestReply
                                                : chat.content
                                        }
                                    </ReactMarkdown>

                                    {/* Message Action Buttons */}
                                    {(!isLatestReply ||
                                        latestReply === chat.content) && (

                                            <div className="messageActions">

                                                {/* Copy Response */}
                                                <CopyButton
                                                    getText={() => chat.content}
                                                    label="Copy response"
                                                />

                                                {/* Regenerate Response */}
                                                {idx === prevChats.length - 1 && (

                                                    <button
                                                        type="button"
                                                        className="regenerateBtn"
                                                        onClick={regenerateReply}
                                                        disabled={loading}
                                                        title="Regenerate response"
                                                        aria-label="Regenerate response"
                                                    >
                                                        <i className={
                                                            loading
                                                                ? "fa-solid fa-spinner fa-spin"
                                                                : "fa-solid fa-rotate-right"
                                                        }></i>
                                                    </button>

                                                )}

                                            </div>
                                        )}

                                </div>
                            )}

                        </div>
                    );
                })}

            </div>
        </>
    );
}

export default Chat;