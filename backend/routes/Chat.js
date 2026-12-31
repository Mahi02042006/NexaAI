
import express from "express";
import TempThread from "../model/TempThread.js";
import getOpenAIAPIRespons from "../utils/TempOpenAi.js";
import multer from "multer";

const router = express.Router();
const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 4 * 1024 * 1024,
        files: 1,
        fields: 2,
        parts: 3
    },

    fileFilter: (req, file, cb) => {

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Only JPG, PNG and WEBP images are allowed."));
        }

    }
});
const uploadImage = (req, res, next) => {

    upload.single("image")(req, res, (err) => {

        if (err) {
            return res
                .status(err.code === "LIMIT_FILE_SIZE" ? 413 : 400)
                .json({
                    error: err.message
                });
        }

        next();

    });

};
const isValidImage = (file) => {

    const buffer = file.buffer;

    if (file.mimetype === "image/jpeg") {
        return buffer.subarray(0, 3).equals(
            Buffer.from([0xff, 0xd8, 0xff])
        );
    }

    if (file.mimetype === "image/png") {
        return buffer.subarray(0, 8).equals(
            Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
        );
    }

    if (file.mimetype === "image/webp") {
        return (
            buffer.toString("ascii", 0, 4) === "RIFF" &&
            buffer.toString("ascii", 8, 12) === "WEBP"
        );
    }

    return false;
};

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
router.post("/chat", uploadImage, async (req, res) => {

    const { threadId, message } = req.body || {};
    const image = req.file;

    if (
        typeof threadId !== "string" ||
        !threadId.trim() ||
        (!message?.trim() && !image)
    ) {
        return res.status(400).json({
            error: "Please enter a message or upload an image."
        });
    }

    if (image && !isValidImage(image)) {
        return res.status(400).json({
            error: "Invalid image file."
        });
    }

    try {

        const userMessage =
            message?.trim() || "Describe and analyze this image.";

        let thread = await TempThread.findOne({
            threadId
        });

        if (!thread) {

            thread = new TempThread({
                threadId,
                title: userMessage,
                messages: []
            });

        }

        // Generate AI response
        const assistantReply = await getOpenAIAPIRespons(
            userMessage,
            image || null
        );

        if (
            typeof assistantReply !== "string" ||
            !assistantReply.trim()
        ) {
            throw new Error("Invalid AI response.");
        }

        // Save user message
        thread.messages.push({
            role: "user",
            content: userMessage,
            imageName: image?.originalname || null
        });

        // Save Nexa's response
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

        console.error("Chat Error:", err);

        res.status(500).json({
            error: "Failed to process chat."
        });

    }

});


//POST: Regenrate resopnse
router.post("/chat/regenerate", async (req, res) => {

    const { threadId } = req.body;

    if (!threadId) {
        return res.status(400).json({
            error: "Thread ID is required."
        });
    }

    try {

        const thread = await TempThread.findOne({
            threadId
        });

        if (!thread) {
            return res.status(404).json({
                error: "Thread not found."
            });
        }

        const messages = thread.messages;
        const lastIndex = messages.length - 1;

        const lastReply = messages[lastIndex];
        const lastUserMessage = messages[lastIndex - 1];

        if (
            lastReply?.role !== "assistant" ||
            lastUserMessage?.role !== "user"
        ) {
            return res.status(400).json({
                error: "No response to regenerate."
            });
        }

        // Generate a new response
        const newReply = await getOpenAIAPIRespons(
            lastUserMessage.content
        );

        if (typeof newReply !== "string" || !newReply.trim()) {
            throw new Error("Invalid AI response.");
        }

        // Replace the last response only if chat is unchanged
        const updatedThread = await TempThread.findOneAndUpdate(
            {
                threadId,
                messages: { $size: messages.length },
                [`messages.${lastIndex}.role`]: "assistant",
                [`messages.${lastIndex}.content`]: lastReply.content,
                [`messages.${lastIndex - 1}.content`]: lastUserMessage.content
            },
            {
                $set: {
                    [`messages.${lastIndex}.content`]: newReply,
                    updatedAt: new Date()
                }
            },
            { new: true }
        );

        if (!updatedThread) {
            return res.status(409).json({
                error: "Chat has changed. Please try again."
            });
        }

        res.status(200).json({
            success: true,
            reply: newReply,
            thread: updatedThread
        });

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: "Failed to regenerate response."
        });

    }
});


// POST: Edit and resubmit the latest user message

router.post("/chat/edit", async (req, res) => {

    const { threadId, messageIndex, message } = req.body;

    if (
        !threadId ||
        !Number.isInteger(messageIndex) ||
        typeof message !== "string" ||
        !message.trim()
    ) {
        return res.status(400).json({
            error: "Invalid input."
        });
    }

    try {

        const thread = await TempThread.findOne({
            threadId
        });

        if (!thread) {
            return res.status(404).json({
                error: "Thread not found."
            });
        }

        const messages = thread.messages;
        const lastIndex = messages.length - 1;

        // Only allow editing the latest user message
        if (
            messageIndex !== lastIndex - 1 ||
            messages[messageIndex]?.role !== "user" ||
            messages[lastIndex]?.role !== "assistant"
        ) {
            return res.status(400).json({
                error: "Only the latest user message can be edited."
            });
        }

        const editedMessage = message.trim();

        // Generate response for the edited message
        const newReply = await getOpenAIAPIRespons(
            editedMessage
        );

        if (typeof newReply !== "string" || !newReply.trim()) {
            throw new Error("Invalid AI response.");
        }

        const updatedFields = {
            [`messages.${messageIndex}.content`]: editedMessage,
            [`messages.${lastIndex}.content`]: newReply,
            updatedAt: new Date()
        };

        // Update title if editing the first question
        if (messageIndex === 0) {
            updatedFields.title = editedMessage;
        }

        const updatedThread = await TempThread.findOneAndUpdate(
            {
                threadId,
                messages: { $size: messages.length },
                [`messages.${messageIndex}.content`]:
                    messages[messageIndex].content,
                [`messages.${lastIndex}.content`]:
                    messages[lastIndex].content
            },
            {
                $set: updatedFields
            },
            { new: true }
        );

        if (!updatedThread) {
            return res.status(409).json({
                error: "Chat has changed. Please try again."
            });
        }

        res.status(200).json({
            success: true,
            reply: newReply,
            thread: updatedThread
        });

    } catch (err) {

        console.error("Edit message error:", err);

        res.status(500).json({
            error: "Failed to edit message."
        });

    }
});


export default router;
