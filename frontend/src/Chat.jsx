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
function Chat({ regenerateReply }) {

    const {
        newChat,
        prevChats,
        reply,
        loading
    } = useContext(MyContext);

    const [latestReply, setLatestReply] = useState("");

    // Word-by-word typing animation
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

    return (
        <>
            {newChat && <h1>Start a New Chat</h1>}

            <div className="chats">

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
                                <p className="userMessage">
                                    {chat.content}
                                </p>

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