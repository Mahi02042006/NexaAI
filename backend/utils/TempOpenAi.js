import "dotenv/config";
import nexaPrompt from "./NexaPrompt.js";

const getOpenAIAPIResponse = async (message, image = null) => {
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