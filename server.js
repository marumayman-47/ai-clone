const express = require("express");
const cors = require("cors");
require("dotenv").config();
const OpenAI = require("openai");
const path = require("path");

// 🟦 استيراد الـ retriever الجديد
const { retrieveRelevantChunks } = require("./retriever");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;

// إنشاء عميل OpenAI
const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Chat عادي (كما كان عندك)
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, useDocs } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res
        .status(400)
        .json({ error: "Messages array is required (role + content)" });
    }

    let promptInput = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    // لو اختار RAG
    if (useDocs) {
      try {
        const lastUserMessage = messages[messages.length - 1].content;
        console.log("User question:", lastUserMessage);
        const relevantChunks = await retrieveRelevantChunks(lastUserMessage);
        console.log("Relevant chunks:", relevantChunks);
        const context = relevantChunks.join("\n\n");
        promptInput.push({
          role: "user",
          content: "Context from docs:\n" + context,
        });
      } catch (err) {
        console.error("RAG Error:", err);
        return res
          .status(500)
          .json({ error: "RAG failed", details: err.message });
      }
    }

    const response = await client.responses.create({
      model: "gpt-4o-mini",
      input: promptInput,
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
/** 
// 🟦 Chat مع الوثائق (RAG)
app.post("/api/chat-docs", async (req, res) => {
  try {
    const { question } = req.body;
    if (!question)
      return res.status(400).json({ error: "Question is required" });

    // 1️⃣ استرجاع أفضل 5 chunks ذات صلة
    const relevantChunks = await retrieveRelevantChunks(question, 5);

    // 2️⃣ دمجها مع السؤال في prompt واحد
    const contextText = relevantChunks.map((c) => c.text).join("\n---\n");
    const prompt = `Answer the question using the context below:\n\n${contextText}\n\nQuestion: ${question}\nAnswer:`;

    // 3️⃣ إرسال للسيرفر ChatGPT
    const response = await client.responses.create({
      model: "gpt-4o-mini",
      input: [{ role: "user", content: prompt }],
    });

    res.json({ answer: response.output_text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});*/

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Serve frontend index.html on root
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "./index.html"));
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
