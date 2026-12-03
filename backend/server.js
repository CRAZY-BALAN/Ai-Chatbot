const express = require("express");
const cors = require("cors");

const app = express();
app.use(express.json());

// Only your website may call this backend (set FRONTEND_URL on Render; "*" = allow all while testing)
app.use(cors({ origin: process.env.FRONTEND_URL || "*" }));

// 👉 API SETTINGS: do NOT type your key here. Set these in Render > Environment.
const API_KEY = process.env.API_KEY;
const API_URL = process.env.API_URL || "https://api.groq.com/openai/v1/chat/completions";
const MODEL = process.env.MODEL || "llama-3.1-8b-instant";

const SYSTEM_PROMPT = "You are a friendly, helpful assistant. Keep answers short and clear.";

// Used by the website to wake the server up early
app.get("/health", (req, res) => res.send("ok"));

app.post("/chat", async (req, res) => {
  try {
    // Accept only clean user/assistant messages, keep the last 10
    const messages = (Array.isArray(req.body.messages) ? req.body.messages : [])
      .filter(m => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-10);

    if (!messages.length) return res.status(400).json({ error: "No message sent" });
    if (!API_KEY) return res.status(500).json({ error: "API_KEY is not set on the server" });

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages]
      })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("AI API error:", data);
      return res.status(500).json({ error: "AI service error" });
    }

    res.json({ reply: data.choices[0].message.content });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Chatbot backend running on port " + PORT));