import express from "express";
import TempThread from "../model/TempThread.js";
import getOpenAIAPIRespons from "../utils/TempOpenAi.js";
import multer from "multer";
import {
    saveAttachment,
    getAttachment,
    deleteThreadAttachments
} from "../utils/FileStorage.js";

const router = express.Router();

// ========================================
// Multer Configuration
// ========================================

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
            "image/webp",
            "application/pdf"
        ];

        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error(
                "Only JPG, PNG, WEBP and PDF files are allowed."
            ));
        }

    }

});

// ========================================
// Retrieve Latest Conversation Attachment
// ========================================

const getLatestAttachment = async (messages, threadId) => {

    const latestAttachment = [...messages]
        .reverse()
        .find(chat =>
            chat.role === "user" &&
            (
                chat.attachmentId ||
                chat.attachmentType ||
                chat.imageName
            )
        );

    if (!latestAttachment?.attachmentId) {
        return null;
    }

    return await getAttachment(
        latestAttachment.attachmentId,
        threadId
    );
};

// ========================================
// Upload Middleware
// ========================================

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

// ========================================
// Attachment Validation
// ========================================

const isValidAttachment = (file) => {

    const buffer = file.buffer;

    // Validate PDF
    if (file.mimetype === "application/pdf") {

        return buffer.toString("ascii", 0, 5) === "%PDF-";

    }

    // Validate JPEG
    if (file.mimetype === "image/jpeg") {

        return buffer.subarray(0, 3).equals(
            Buffer.from([0xff, 0xd8, 0xff])
        );

    }

    // Validate PNG
    if (file.mimetype === "image/png") {

        return buffer.subarray(0, 8).equals(
            Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
        );

    }

    // Validate WEBP
    if (file.mimetype === "image/webp") {

        return (
            buffer.toString("ascii", 0, 4) === "RIFF" &&
            buffer.toString("ascii", 8, 12) === "WEBP"
        );

    }

    return false;

};

// ========================================
// POST: Test Route
// ========================================

router.post("/test", async (req, res) => {

    try {

        const thread = new TempThread({
            threadId: "xyz",
            title: "Testing New Thread"
        });

        const response = await thread.save();

        res.json(response);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: "Failed to save in DB"
        });

    }

});

// ========================================
// GET: Fetch All Threads
// ========================================

router.get("/thread", async (req, res) => {

    try {

        const threads = await TempThread.find({})
            .sort({ updatedAt: -1 });

        res.json(threads);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: "Failed to fetch threads"
        });

    }

});

// ========================================
// GET: Fetch Particular Chat Thread
// ========================================

router.get("/thread/:threadId", async (req, res) => {

    const { threadId } = req.params;

    try {

        const thread = await TempThread.findOne({
            threadId
        });

        if (!thread) {

            return res.status(404).json({
                error: "Thread not found!"
            });

        }

        res.json(thread.messages);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            error: "Failed to fetch chat"
        });

    }

});

// ========================================
// DELETE: Delete Chat Thread and Attachments
// ========================================

router.delete("/thread/:threadId", async (req, res) => {

    const { threadId } = req.params;

    if (
        typeof threadId !== "string" ||
        !threadId.trim()
    ) {
        return res.status(400).json({
            error: "Thread ID is required."
        });
    }

    try {

        // Delete conversation
        await TempThread.findOneAndDelete({
            threadId
        });

        // Delete all GridFS files belonging
        // to this conversation
        const deletedAttachments =
            await deleteThreadAttachments(threadId);

        res.status(200).json({

            success: "Thread deleted successfully",

            deletedAttachments

        });

    } catch (err) {

        console.error("Delete Thread Error:", err);

        res.status(500).json({
            error: "Deletion could not be completed. Please try again."
        });

    }

});

// ========================================
// POST: Create or Continue Chat
// Supports Text, Images, PDFs and Memory
// ========================================

router.post("/chat", uploadImage, async (req, res) => {

    const { threadId, message } = req.body || {};
    const image = req.file;

    // Validate request
    if (
        typeof threadId !== "string" ||
        !threadId.trim() ||
        (message != null && typeof message !== "string") ||
        (!message?.trim() && !image)
    ) {
        return res.status(400).json({
            error: "Please enter a message or upload an image or PDF."
        });
    }

    // Validate attachment
    if (image && !isValidAttachment(image)) {
        return res.status(400).json({
            error: "Invalid attachment file."
        });
    }

    try {

        // Default prompt based on attachment type
        const userMessage = message?.trim() || (
            image?.mimetype === "application/pdf"
                ? "Summarize and explain this PDF document."
                : "Describe and analyze this image."
        );

        // Find existing conversation
        let thread = await TempThread.findOne({
            threadId
        });

        // Create new conversation
        if (!thread) {

            thread = new TempThread({
                threadId,
                title: userMessage,
                messages: []
            });

        }

        // ========================================
        // Retrieve Previous Attachment
        // ========================================

        let contextAttachment = image || null;

        // If no new attachment is uploaded,
        // retrieve the previous attachment

        if (!contextAttachment) {

            contextAttachment = await getLatestAttachment(
                thread.messages,
                threadId
            );

        }

        // ========================================
        // Generate Nexa Response
        // ========================================

        const assistantReply = await getOpenAIAPIRespons(
            userMessage,
            contextAttachment,
            thread.messages
        );

        if (
            typeof assistantReply !== "string" ||
            !assistantReply.trim()
        ) {
            throw new Error("Invalid AI response.");
        }

        // ========================================
        // Save Newly Uploaded Attachment
        // ========================================

        let attachmentId = null;

        if (image) {

            attachmentId = await saveAttachment(
                image,
                threadId
            );

        }

        // ========================================
        // Save User Message
        // ========================================

        thread.messages.push({

            role: "user",

            content: userMessage,

            imageName: image?.originalname || null,

            attachmentType: image?.mimetype || null,

            attachmentId

        });

        // ========================================
        // Save Assistant Response
        // ========================================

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

// ========================================
// POST: Regenerate Response
// ========================================

router.post("/chat/regenerate", async (req, res) => {

    const { threadId } = req.body || {};

    if (
        typeof threadId !== "string" ||
        !threadId.trim()
    ) {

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

        // Validate latest user and assistant messages
        if (
            lastReply?.role !== "assistant" ||
            lastUserMessage?.role !== "user"
        ) {

            return res.status(400).json({
                error: "No response to regenerate."
            });

        }

        // Generate a new response
        // Retrieve attachment available at this point
        const contextAttachment = await getLatestAttachment(
            messages.slice(0, lastIndex),
            threadId
        );

        // Handle older or missing attachments
        if (
            (
                lastUserMessage.imageName ||
                lastUserMessage.attachmentType ||
                lastUserMessage.attachmentId
            ) &&
            !contextAttachment
        ) {
            return res.status(400).json({
                error: "Attachment is unavailable. Please upload it again."
            });
        }

        // Generate a new response
        const newReply = await getOpenAIAPIRespons(
            lastUserMessage.content,
            contextAttachment,
            messages.slice(0, lastIndex - 1)
        );

        if (
            typeof newReply !== "string" ||
            !newReply.trim()
        ) {

            throw new Error("Invalid AI response.");

        }

        // Replace the last response only if chat is unchanged
        const updatedThread = await TempThread.findOneAndUpdate(

            {
                threadId,

                messages: {
                    $size: messages.length
                },

                [`messages.${lastIndex}.role`]:
                    "assistant",

                [`messages.${lastIndex}.content`]:
                    lastReply.content,

                [`messages.${lastIndex - 1}.content`]:
                    lastUserMessage.content
            },

            {
                $set: {
                    [`messages.${lastIndex}.content`]:
                        newReply,

                    updatedAt: new Date()
                }
            },

            {
                new: true
            }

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

        console.error("Regeneration Error:", err);

        res.status(500).json({
            error: "Failed to regenerate response."
        });

    }

});

// ========================================
// POST: Edit and Resubmit Latest Message
// ========================================

router.post("/chat/edit", async (req, res) => {

    const {
        threadId,
        messageIndex,
        message
    } = req.body || {};

    // Validate input
    if (
        typeof threadId !== "string" ||
        !threadId.trim() ||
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


        // Attachment bytes are not stored
        if (
            messages[messageIndex].imageName ||
            messages[messageIndex].attachmentType
        ) {

            return res.status(400).json({
                error: "Please upload the attachment again to edit this message."
            });

        }

        // Generate a response for the edited message
        const editedMessage = message.trim();

        // Retrieve attachment available when the
        // original message was sent
        const contextAttachment = await getLatestAttachment(
            messages.slice(0, messageIndex + 1),
            threadId
        );

        const originalMessage = messages[messageIndex];

        if (
            (
                originalMessage.imageName ||
                originalMessage.attachmentType ||
                originalMessage.attachmentId
            ) &&
            !contextAttachment
        ) {
            return res.status(400).json({
                error: "Attachment is unavailable. Please upload it again."
            });
        }

        // Generate response for the edited message
        const newReply = await getOpenAIAPIRespons(
            editedMessage,
            contextAttachment,
            messages.slice(0, messageIndex)
        );

        if (
            typeof newReply !== "string" ||
            !newReply.trim()
        ) {

            throw new Error("Invalid AI response.");

        }

        // Prepare fields to update
        const updatedFields = {

            [`messages.${messageIndex}.content`]:
                editedMessage,

            [`messages.${lastIndex}.content`]:
                newReply,

            updatedAt: new Date()

        };

        // Update title when editing the first message
        if (messageIndex === 0) {

            updatedFields.title = editedMessage;

        }

        const updatedThread = await TempThread.findOneAndUpdate(

            {
                threadId,

                messages: {
                    $size: messages.length
                },

                [`messages.${messageIndex}.content`]:
                    messages[messageIndex].content,

                [`messages.${lastIndex}.content`]:
                    messages[lastIndex].content
            },

            {
                $set: updatedFields
            },

            {
                new: true
            }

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

        console.error("Edit Message Error:", err);

        res.status(500).json({
            error: "Failed to edit message."
        });

    }

});

export default router;