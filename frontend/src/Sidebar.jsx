import "./Sidebar.css";

function Sidebar(){
    return (
        <div className="sidebar">
           {/* new chat button */}

            <button>
                {/* <img src="src/assets/blacklogo.png" alt="nexaAI Logo" style={{width:"20%", backgroundColor:"#d2c8c8", borderRadius:"100px"}}></img> */}
                <h4>NexaAI</h4>
                <i className ="fa-solid fa-wand-magic-sparkles"></i>
            </button>

           {/* History */}

            <ul className="history">
                <li>History 1</li>
                <li>History 2</li>
                <li>History 3</li>
            </ul>

           {/* sign */}
           <div className="sign">
                <p>By Mahi Khandelwal &hearts;</p>
           </div>
        </div>
    )
}

export default Sidebar;