// import "dotenv/config";
// import nexaPrompt from "./NexaPrompt.js";
// const getOpenAIAPIResponse = async (message) => {

//     const options = {
//         method: "POST",
//         headers: {
//             "Content-Type": "application/json",
//             "Authorization": `Bearer ${process.env.GEMINI_API_KEY}`
//         },
//         body: JSON.stringify({
//             model: "gemini-3.5-flash-lite",
//             messages: [
//                 {
//                     role: "system",
//                     content: nexaPrompt
//                 },
//                 {
//                     role: "user",
//                     content: message
//                 }
//             ]
//         })
//     };
//     try {
//         const response = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", options);
//         const data = await response.json();
//         //console.log(data);
//         //res.send(data);
//         /*if (!response.ok) {
//             return res.status(response.status).json(data);
//         }
//         res.json({
//             reply: data.choices[0].message.content
//         });*/
//         return data.choices[0].message.content;
//     } catch (err) {
//         console.log(err);
//     }
// }

// export default getOpenAIAPIResponse;

import "dotenv/config";
import nexaPrompt from "./NexaPrompt.js";

const getOpenAIAPIResponse = async (message) => {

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
                    content: message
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