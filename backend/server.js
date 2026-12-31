/* method - 1
  import { GoogleGenAI } from "@google/genai";
 import dotenv from "dotenv";

 dotenv.config();

 const ai = new GoogleGenAI({
     apiKey: process.env.GEMINI_API_KEY
 })
  const response = await ai.models.generateContent({
     model: "gemini-3.5-flash-lite",
     contents: "Difference between model and tokens?"
});

console.log(response.text);*/



// ====================
// Method 2
// ====================

import express from "express";
import "dotenv/config";
import cors from "cors";
import mongoose from "mongoose";
import chatRoutes from "./routes/Chat.js";
// import TempThread from "./model/TempThread.js";

//import { Messages } from "openai/resources/chat/completions.js";

const app = express();
const PORT = process.env.PORT || 8000;

const allowedOrigins = [
    "http://localhost:5173",
    "https://nexaai02.vercel.app",
    "https://nexaai02-git-main-projects-by-mahi.vercel.app",
    process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));

app.use(express.json());

app.get("/", (req, res) => {
    res.status(200).json({
        name: "NexaAI",
        message: "AI Backend is running successfully!",
        status: "Active"
    });
});
app.use("/api", chatRoutes);

const connectDB = async() => {
    try{
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connected with DB")
    }
    catch(err){
        console.log("Failed to connect with DB", err);
    }
}


app.post("/test", async (req, res) => {
    const { messages } = req.body;
    console.log("Received messages:", messages);

    if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({
            error: "Invalid messages format"
        });
    }
    const options = {
        method: "POST",
        headers:{
            "Content-Type": "application/json",
            "Authorization" : `Bearer ${process.env.GEMINI_API_KEY}`
        },
        body: JSON.stringify({
            model: "gemini-3.5-flash-lite",
            messages: messages
        })
    };
    try{
        const response = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", options);
        const data = await response.json();
        //console.log(data);
        //res.send(data);
        if (!response.ok) {
            return res.status(response.status).json(data);
        }
        res.json({
            reply: data.choices[0].message.content
        });

    }catch(err){
        console.log(err);
        res.status(500).json({
        error: err.message
        });
    }
});


app.listen(PORT, ()=>{
    console.log(`server running on ${PORT}`);
    connectDB();
});