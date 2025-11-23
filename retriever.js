// retriever.js
const fs = require("fs");
const path = require("path");
const OpenAI = require("openai");

// تحميل vector store
const VECTOR_STORE_PATH = path.join(__dirname, "vector_store.json");
let vectorStore = [];

// لو الملف موجود، نقرأه مرة واحدة عند بداية السيرفر
if (fs.existsSync(VECTOR_STORE_PATH)) {
  const data = fs.readFileSync(VECTOR_STORE_PATH, "utf8");
  vectorStore = JSON.parse(data);
  console.log(`Loaded ${vectorStore.length} chunks from vector_store.json`);
} else {
  console.warn("vector_store.json not found! Run indexer.js first.");
}

// إنشاء عميل OpenAI (نفس API Key الموجود في .env)
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * دالة لحساب الـ similarity بين embeddingين
 * (نستخدم cosine similarity)
 */
function cosineSimilarity(vecA, vecB) {
  let dot = 0.0;
  let normA = 0.0;
  let normB = 0.0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * دالة رئيسية لاسترجاع أفضل N chunks من vector store
 * بناءً على السؤال
 */
async function retrieveRelevantChunks(question, topK = 5) {
  // 1️⃣ عمل embedding للسؤال
  const resp = await client.embeddings.create({
    model: "text-embedding-3-small",
    input: question,
  });
  const questionEmbedding = resp.data[0].embedding;

  // 2️⃣ حساب similarity لكل chunk
  const scored = vectorStore.map((chunk) => ({
    ...chunk,
    score: cosineSimilarity(questionEmbedding, chunk.embedding),
  }));

  // 3️⃣ ترتيب من الأعلى للأقل
  scored.sort((a, b) => b.score - a.score);

  // 4️⃣ إعادة أفضل topK كنصوص فقط
  return scored.slice(0, topK).map((chunk) => chunk.text);
}

module.exports = { retrieveRelevantChunks };
