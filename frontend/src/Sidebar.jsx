import "./Sidebar.css";
import { useContext, useEffect } from "react";
import MyContext from "./MyContext.jsx";
import { v4 as uuidv4 } from "uuid";

function Sidebar() {

    const {
        allThreads,
        setAllThreads,
        currThreadId,
        prevChats,
        setNewChat,
        setPrompt,
        setReply,
        setCurrThreadId,
        setPrevChats,
        loading,
        setLoading
    } = useContext(MyContext);

    useEffect(() => {

        const getAllThreads = async () => {
            try {

                const response = await fetch(
                    `${import.meta.env.VITE_API_URL}/api/thread`
                );

                if (!response.ok) {
                    throw new Error("Failed to fetch chat history");
                }

                const res = await response.json();

                const filteredData = res.map(thread => ({
                    threadId: thread.threadId,
                    title: thread.title
                }));

                console.log("Chat history:", filteredData);

                setAllThreads(filteredData);

            } catch (err) {
                console.error("Error fetching history:", err);
            }
        };

        getAllThreads();

    }, [currThreadId, prevChats.length, setAllThreads]);

    const createNewChat = () => {
        if (loading) return;
        setNewChat(true);
        setPrompt("");
        setReply(null);
        setCurrThreadId(uuidv4());
        setPrevChats([]);
    }

    const changeThread = async (newThreadId) => {

        if (loading) return;

        setLoading(true);

        try {

            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/api/thread/${newThreadId}`
            );

            if (!response.ok) {
                throw new Error("Failed to load chat.");
            }

            const data = await response.json();

            if (!Array.isArray(data)) {
                throw new Error("Invalid chat history.");
            }

            setCurrThreadId(newThreadId);
            setPrompt("");
            setReply(null);
            setPrevChats(data);
            setNewChat(false);

        } catch (err) {

            console.error(err);

        } finally {

            setLoading(false);

        }
    };


    const deleteThread = async (threadId) => {
        try {
            if (loading) return;
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/thread/${threadId}`, { method: "DELETE" });
            const res = await response.json();
            console.log(res);

            //re rendering updated threads
            setAllThreads(prev => prev.filter(thread => thread.threadId != threadId));
            if (threadId === currThreadId) {
                createNewChat();
            }
        }
        catch (err) {
            console.log(err);
        }
    }
    return (
        <div className="sidebar">

            {/* New chat button */}

            <button onClick={createNewChat}>
                <h4>NexaAI</h4>
                <i className="fa-solid fa-wand-magic-sparkles"></i>
            </button>

            {/* Chat History */}

            <ul className="history">

                {
                    allThreads?.map(thread => (
                        <li
                            key={thread.threadId}
                            className={
                                currThreadId === thread.threadId
                                    ? "highlighted"
                                    : ""
                            }
                            onClick={() => changeThread(thread.threadId)}
                        >
                            {thread.title}
                            <i className="fa-solid fa-xmark" onClick={(e) => {
                                e.stopPropagation(); //stop event bubbling
                                deleteThread(thread.threadId)
                            }}></i>
                        </li>
                    ))
                }

            </ul>

            {/* Signature */}

            <div className="sign">
                <p>By Mahi Khandelwal &hearts;</p>
            </div>

        </div>
    );
}

export default Sidebar;