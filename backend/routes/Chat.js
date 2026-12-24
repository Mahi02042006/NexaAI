
import express from "express";
import TempThread from "../model/TempThread.js";
import getOpenAIAPIRespons from "../utils/TempOpenAi.js";


const router = express.Router();

// Test: Create a new thread
router.post("/test", async (req, res) => {
    try {
        const thread = new TempThread({
            threadId: "xyz",
            title: "Testing New Thread"
        });

        const response = await thread.save();
        res.json(response);

    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Failed to save in DB" });
    }
});


// GET: Fetch all threads
router.get("/thread", async (req, res) => {
    try {
        const threads = await TempThread.find({})
            .sort({ updatedAt: -1 });

        res.json(threads);

    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Failed to fetch threads" });
    }
});


// GET: Fetch messages of a particular thread
router.get("/thread/:threadId", async (req, res) => {
    const { threadId } = req.params;

    try {
        const thread = await TempThread.findOne({ threadId });

        if (!thread) {
            return res.status(404).json({
                error: "Thread not found!"
            });
        }

        res.json(thread.messages);

    } catch (err) {
        console.log(err);
        res.status(500).json({ error: "Failed to fetch chat" });
    }
});


// DELETE: Delete a thread
router.delete("/thread/:threadId", async (req, res) => {
    const { threadId } = req.params;

    try {
        const deletedThread = await TempThread.findOneAndDelete({
            threadId
        });

        if (!deletedThread) {
            return res.status(404).json({
                error: "Thread could not be deleted"
            });
        }

        res.status(200).json({
            success: "Thread deleted successfully"
        });

    } catch (err) {
        console.log(err);
        res.status(500).json({
            error: "Couldn't delete. Try again."
        });
    }
});


// POST: Create or continue a chat
router.post("/chat", async (req, res) => {
    const { threadId, message } = req.body;

    if (!threadId || !message) {
        return res.status(400).json({
            error: "Missing required fields"
        });
    }

    try {
        let thread = await TempThread.findOne({ threadId });

        if (!thread) {
            thread = new TempThread({
                threadId,
                title: message,
                messages: [{
                    role: "user",
                    content: message
                }]
            });
        } else {
            thread.messages.push({
                role: "user",
                content: message
            });
        }

        const assistantReply = await getOpenAIAPIRespons(message);
        thread.messages.push({
            role: "assistant",
            content: assistantReply
        });
        thread.updatedAt = new Date();
        await thread.save();
        res.status(200).json({
        success: true,
        reply: assistantReply,
        thread
    });

    } catch (err) {
        console.log(err);
        res.status(500).json({
            error: "Failed to process chat"
        });
    }
});

export default router;
