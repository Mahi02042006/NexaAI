import './App.css';
import Sidebar from './Sidebar.jsx';
import ChatWindow from './ChatWindow.jsx';
import MyContext from './MyContext.jsx';


function App() {
  const providerValues = {}; //passing down values from here  
  return (
    <div className='main'>
      <MyContext.Provider values = {providerValues} >
        <Sidebar/>
        <ChatWindow/>
      </MyContext.Provider>
    </div>
  )
}

export default App
