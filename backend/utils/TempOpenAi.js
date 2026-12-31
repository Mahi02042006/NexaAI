import "dotenv/config";
import nexaPrompt from "./NexaPrompt.js";

const getOpenAIAPIResponse = async (
    message,
    image = null,
    history = []
) => {
    //remebers latest converssation
    const conversationHistory = history
        .filter(chat =>
            ["user", "assistant"].includes(chat.role) &&
            typeof chat.content === "string" &&
            chat.content.trim()
        )
        .slice(-12)
        .map(chat => ({
            role: chat.role,
            content: chat.content
        }));
    // Handle PDF documents
    if (image?.mimetype === "application/pdf") {

        const response = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": process.env.GEMINI_API_KEY
                },

                body: JSON.stringify({

                    systemInstruction: {
                        parts: [
                            {
                                text: nexaPrompt
                            }
                        ]
                    },

                    contents: [

                        ...conversationHistory.map(chat => ({
                            role: chat.role === "assistant"
                                ? "model"
                                : "user",

                            parts: [
                                {
                                    text: chat.content
                                }
                            ]
                        })),

                        {
                            role: "user",

                            parts: [
                                {
                                    text: message
                                },
                                {
                                    inlineData: {
                                        mimeType: "application/pdf",
                                        data: image.buffer.toString("base64")
                                    }
                                }
                            ]
                        }

                    ]
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.error?.message || "PDF analysis failed."
            );

        }

        const reply = data.candidates?.[0]?.content?.parts
            ?.filter(part => !part.thought && typeof part.text === "string")
            .map(part => part.text)
            .join("\n");

        if (!reply?.trim()) {

            throw new Error("Nexa returned an empty response.");

        }

        return reply;
    }
    const userContent = image
        ? [
            {
                type: "text",
                text: message
            },
            {
                type: "image_url",
                image_url: {
                    url: `data:${image.mimetype};base64,${image.buffer.toString("base64")}`
                }
            }
        ]
        : message;
    const options = {
        method: "POST",

        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.GEMINI_API_KEY}`
        },

        body: JSON.stringify({
            model: "gemini-3.5-flash-lite",

            messages: [
                {
                    role: "system",
                    content: nexaPrompt
                },
                ...conversationHistory,
                {
                    role: "user",
                    content: userContent
                }
            ]
        })
    };

    try {
        const response = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
            options
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error?.message || "Gemini API request failed"
            );
        }

        const reply = data.choices?.[0]?.message?.content;

        if (typeof reply !== "string" || !reply.trim()) {
            throw new Error("Nexa returned an empty response");
        }

        return reply;

    } catch (err) {
        console.error("Nexa API Error:", err.message);
        throw err;
    }
};

export default getOpenAIAPIResponse;