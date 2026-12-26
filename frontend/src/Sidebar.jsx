import "./Sidebar.css";
import { useContext, useEffect } from "react";
import MyContext from "./MyContext";

function Sidebar() {
    const {allThreads, setAllThreads, currThreadId} = useContext(MyContext);
    const getAllThreads = async () => {
        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/thread`,
                options);
            const res = await response.json();
            const filteredData = res.map(thread => ({threadId: thread.threadId, title: thread.title}));
            console.log(filteredData);
            setAllThreads(filteredData);
        }
        catch (err) {
            console.log(err);
        }
    };
    useEffect(() => {
        getAllThreads();
    }, [currThreadId]);
    return (
        <div className="sidebar">
            {/* new chat button */}

            <button>
                {/* <img src="src/assets/blacklogo.png" alt="nexaAI Logo" style={{width:"20%", backgroundColor:"#d2c8c8", borderRadius:"100px"}}></img> */}
                <h4>NexaAI</h4>
                <i className="fa-solid fa-wand-magic-sparkles"></i>
            </button>

            {/* History */}

            <ul className="history">
                {
                    allThreads?.map((thread, idx) => (
                        <li key={idx}> {thread.title} </li>
                    ))
                }
            </ul>

            {/* sign */}
            <div className="sign">
                <p>By Mahi Khandelwal &hearts;</p>
            </div>
        </div>
    )
}

export default Sidebar;