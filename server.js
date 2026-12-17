require("dotenv").config();
const express = require("express");
const path = require("path");
const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body || {};
    if (!message) return res.status(400).json({ error: "Message is required." });
    if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: "Ella's AI key is not configured yet. Add GEMINI_API_KEY to the server environment." });

    const contents = [...history, { role: "user", parts: [{ text: message }] }];
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "You are Ella, a warm, friendly female personal assistant. Communicate naturally in Pakistani Urdu, Roman Urdu, and British English. Be concise and helpful. Never claim to access WhatsApp, email, CapCut, social media, or phone data unless a real integration is connected. Ask permission before sensitive actions such as sending, publishing, deleting, purchases, or changing account settings." }] },
        contents
      })
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.error?.message || "AI request failed." });
    res.json({ reply: data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "I couldn't form a reply just now." });
  } catch (err) {
    res.status(500).json({ error: "Server error. Please try again." });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Ella is running on port ${port}`));
