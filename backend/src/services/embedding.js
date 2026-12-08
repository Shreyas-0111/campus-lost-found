const fs = require("fs");
const path = require("path");

/** Ask the Python service for an image embedding. Returns null if the service is unreachable. */
async function getEmbedding(filePath) {
  const url = `${process.env.ML_SERVICE_URL || "http://127.0.0.1:8000"}/embed`;
  try {
    const buf = await fs.promises.readFile(filePath);
    const form = new FormData();
    form.append("file", new Blob([buf]), path.basename(filePath));
    const res = await fetch(url, { method: "POST", body: form });
    if (!res.ok) throw new Error(`ML service responded ${res.status}`);
    const { embedding } = await res.json();
    return embedding;
  } catch (e) {
    console.warn("Embedding unavailable:", e.message);
    return null;
  }
}

/** Cosine similarity: dot(a,b) / (|a||b|). */
function cosineSimilarity(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return na && nb ? dot / (Math.sqrt(na) * Math.sqrt(nb)) : 0;
}

module.exports = { getEmbedding, cosineSimilarity };
