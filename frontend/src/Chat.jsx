import "./Chat.css";
import { useContext, useState, useEffect } from "react";
import MyContext from "./MyContext.jsx";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";

function Chat() {

    const { newChat, prevChats, reply } = useContext(MyContext);

    const [latestReply, setLatestReply] = useState("");

    // Word-by-word typing animation
    useEffect(() => {
        if(reply === null){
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
                            key={idx}
                        >

                            {chat.role === "user" ? (

                                <p className="userMessage">
                                    {chat.content}
                                </p>

                            ) : (

                                <div className="gptMessage">

                                    <ReactMarkdown
                                        rehypePlugins={[rehypeHighlight]}
                                    >
                                        {
                                            isLatestReply
                                                ? latestReply
                                                : chat.content
                                        }
                                    </ReactMarkdown>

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