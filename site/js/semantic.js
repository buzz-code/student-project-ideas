// Semantic search: finds ideas that are close in meaning to the query, also when
// they share no word with it and when the query is in English.
// app.js imports this file only when the reader searches, so the first page
// load does not pay for it. The model runs in semantic-worker.js.

/**
 * @param info  the `semantic` entry of data/index.json (file, dim, count, scale, model, model_bytes)
 * @param onProgress  called with 0-100 while the model downloads
 * @returns {Promise<{scores: (query: string) => Promise<Float32Array>, loadMs: number}>}
 */
export async function loadSemantic(info, onProgress = () => {}) {
  const worker = new Worker(new URL('./semantic-worker.js', import.meta.url), { type: 'module' });
  const waiting = new Map();
  let nextId = 1;
  let ready;
  let failed;
  const loaded = new Promise((resolve, reject) => { ready = resolve; failed = reject; });

  worker.onmessage = (e) => {
    const msg = e.data;
    if (msg.type === 'progress') onProgress(msg.percent);
    else if (msg.type === 'ready') ready(msg.ms);
    else if (msg.type === 'vector') { waiting.get(msg.id)?.resolve(msg); waiting.delete(msg.id); }
    else if (msg.type === 'error') {
      if (waiting.has(msg.id)) { waiting.get(msg.id).reject(new Error(msg.message)); waiting.delete(msg.id); }
      else failed(new Error(msg.message));
    }
  };
  worker.onerror = (e) => { e.preventDefault(); failed(new Error(e.message || 'semantic worker failed')); };

  const dataUrl = new URL(`../data/${info.file}`, import.meta.url);
  const vectorsPromise = fetch(dataUrl).then((r) => {
    if (!r.ok) throw new Error(`${info.file}: ${r.status}`);
    return r.arrayBuffer();
  }).then((b) => new Int8Array(b));
  worker.postMessage({
    type: 'init',
    modelUrl: new URL(`../model/${info.model}`, import.meta.url).href,
    vocabUrl: new URL('../model/vocab.json', import.meta.url).href,
    wasmUrl: new URL('../vendor/ort/', import.meta.url).href,
    modelBytes: info.model_bytes || 0,
  });

  let vectors;
  let loadMs;
  try {
    [vectors, loadMs] = await Promise.all([vectorsPromise, loaded]);
    if (vectors.length !== info.count * info.dim) throw new Error('embeddings.bin does not match index.json');
  } catch (err) {
    worker.terminate();
    throw err;
  }

  const { dim, count, scale } = info;
  const cache = new Map();
  /** The cosine similarity of the query to every idea, in the order of index.json. */
  async function scores(query) {
    if (cache.has(query)) return cache.get(query);
    const id = nextId++;
    const msg = await new Promise((resolve, reject) => {
      waiting.set(id, { resolve, reject });
      worker.postMessage({ type: 'embed', id, text: query });
    });
    const q = msg.vector;
    const out = new Float32Array(count);
    for (let n = 0, at = 0; n < count; n++) {
      let dot = 0;
      for (let d = 0; d < dim; d++) dot += q[d] * vectors[at++];
      out[n] = dot / scale;
    }
    out.ms = msg.ms;
    out.ids = msg.ids;
    if (cache.size > 200) cache.clear();
    cache.set(query, out);
    return out;
  }
  return { scores, loadMs };
}
