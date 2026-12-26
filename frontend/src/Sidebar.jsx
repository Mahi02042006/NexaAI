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
        setPrevChats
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
        setNewChat(true);
        setPrompt("");
        setReply(null);
        setCurrThreadId(uuidv4());
        setPrevChats([]);
    }

    const changeThread = async (newThreadId) => {
        setCurrThreadId(newThreadId);
        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/thread/${newThreadId}`);
            const res = await response.json();

            console.log(res);
            setPrevChats(res);
            setNewChat(false);
        }
        catch (err) {
            console.log(err);
        }
    }


    const deleteThread = async (threadId) =>{
        try{
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/thread/${threadId}`, {method: "DELETE"});
            const res = await response.json();
            console.log(res);

            //re rendering updated threads
            setAllThreads(prev => prev.filter(thread => thread.threadId != threadId));
            if(threadId === currThreadId){
                createNewChat();
            }
        }
        catch(err){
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