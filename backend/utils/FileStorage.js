import mongoose from "mongoose";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const BUCKET_NAME = "attachments";
const MAX_FILE_SIZE = 4 * 1024 * 1024;

// ========================================
// Initialize GridFS Bucket
// ========================================

const getBucket = () => {

    if (!mongoose.connection.db) {
        throw new Error("MongoDB is not connected.");
    }

    return new mongoose.mongo.GridFSBucket(
        mongoose.connection.db,
        {
            bucketName: BUCKET_NAME
        }
    );
};

// ========================================
// Save Attachment
// ========================================

export const saveAttachment = async (file, threadId) => {

    if (!threadId || !Buffer.isBuffer(file?.buffer)) {
        throw new Error("Invalid attachment.");
    }

    if (file.buffer.length > MAX_FILE_SIZE) {
        throw new Error("Attachment is too large.");
    }

    const bucket = getBucket();

    const uploadStream = bucket.openUploadStream(
        file.originalname,
        {
            metadata: {
                threadId,
                mimeType: file.mimetype
            }
        }
    );

    await pipeline(
        Readable.from([file.buffer]),
        uploadStream
    );

    return uploadStream.id.toString();
};

// ========================================
// Retrieve Attachment
// ========================================

export const getAttachment = async (fileId, threadId) => {

    if (!threadId || !mongoose.Types.ObjectId.isValid(fileId)) {
        return null;
    }

    const bucket = getBucket();

    const id = new mongoose.Types.ObjectId(fileId);

    const file = await bucket.find({
        _id: id,
        "metadata.threadId": threadId
    }).next();

    if (!file) {
        return null;
    }

    if (file.length > MAX_FILE_SIZE) {
        throw new Error("Stored attachment is too large.");
    }

    const chunks = [];

    const downloadStream = bucket.openDownloadStream(id);

    for await (const chunk of downloadStream) {
        chunks.push(chunk);
    }

    return {
        originalname: file.filename,
        mimetype: file.metadata.mimeType,
        buffer: Buffer.concat(chunks),
        size: file.length
    };
};

// ========================================
// Delete Attachment
// ========================================

export const deleteAttachment = async (fileId, threadId) => {

    if (!threadId || !mongoose.Types.ObjectId.isValid(fileId)) {
        return false;
    }

    const bucket = getBucket();

    const id = new mongoose.Types.ObjectId(fileId);

    const file = await bucket.find({
        _id: id,
        "metadata.threadId": threadId
    }).next();

    if (!file) {
        return false;
    }

    await bucket.delete(id);

    return true;
};


// ========================================
// Delete All Attachments of a Thread
// ========================================

export const deleteThreadAttachments = async (threadId) => {

    if (
        typeof threadId !== "string" ||
        !threadId.trim()
    ) {
        throw new Error("Invalid thread ID.");
    }

    const bucket = getBucket();

    const cursor = bucket.find({
        "metadata.threadId": threadId
    });

    let deletedCount = 0;

    for await (const file of cursor) {

        await bucket.delete(file._id);

        deletedCount++;

    }

    return deletedCount;
};