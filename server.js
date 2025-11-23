const express = require("express");
const cors = require("cors");
require("dotenv").config();
const OpenAI = require("openai");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

// إنشاء عميل OpenAI
const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Chat endpoint (باستخدام API الجديدة)
app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res
        .status(400)
        .json({ error: "Messages array is required (role + content)" });
    }

    // إرسال طلب إلى API الجديدة v1/responses
    const response = await client.responses.create({
      model: "gpt-4o-mini",
      input: messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
    });

    res.json({
      message: response.output_text,
      usage: response.usage,
    });
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({
      error: "Internal server error",
      details: error.message,
    });
  }
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Serve frontend index.html on root
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/index.html"));
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
