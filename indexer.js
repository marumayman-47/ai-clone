const fs = require("fs");
const path = require("path");
require("dotenv").config();

// تقسيم النص إلى chunks
function chunkText(text, maxLen = 800) {
  const paragraphs = text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const chunks = [];
  let current = "";
  for (const p of paragraphs) {
    if ((current + "\n" + p).length > maxLen) {
      if (current) chunks.push(current);
      current = p;
    } else {
      current = current ? current + "\n" + p : p;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

// **نسخة مؤقتة من embedText**
async function embedText(text) {
  // هترجع مصفوفة أصفار بنفس طول embedding الحقيقي (1536 عادة)
  return Array(1536).fill(0);
}

// قراءة PDF باستخدام pdf-parse
const pdfParse = require("pdf-parse");
async function processPdfFile(filepath) {
  const data = fs.readFileSync(filepath);
  const pdfData = await pdfParse(data);
  return chunkText(pdfData.text);
}

// ملفات TXT و MD
async function processPlainFile(filepath) {
  const txt = fs.readFileSync(filepath, "utf8");
  return chunkText(txt);
}

// فهرسة مجلد
async function indexFolder(folderPath, outFile = "vector_store.json") {
  const files = fs.readdirSync(folderPath);
  const store = [];

  for (const f of files) {
    const full = path.join(folderPath, f);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) continue;

    let chunks = [];
    if (f.toLowerCase().endsWith(".pdf")) {
      chunks = await processPdfFile(full);
    } else if (
      f.toLowerCase().endsWith(".txt") ||
      f.toLowerCase().endsWith(".md")
    ) {
      chunks = await processPlainFile(full);
    } else {
      console.log(`Skipping unsupported file: ${f}`);
      continue;
    }

    for (const chunk of chunks) {
      const emb = await embedText(chunk);
      store.push({
        id: `${f}::${store.length}`,
        source: f,
        text: chunk,
        embedding: emb,
      });
    }
    console.log(`Indexed ${f} -> ${chunks.length} chunks`);
  }

  fs.writeFileSync(outFile, JSON.stringify(store, null, 2));
  console.log("Saved vector store:", outFile);
}

// CLI
if (require.main === module) {
  const folder = process.argv[2] || "./docs";
  const out = process.argv[3] || "vector_store.json";
  indexFolder(folder, out).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { indexFolder };
