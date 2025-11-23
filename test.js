const { retrieveRelevantChunks } = require("./retriever");

async function test() {
  const chunks = await retrieveRelevantChunks("Explain what AI is", 3);
  console.log(chunks);
}

test();
