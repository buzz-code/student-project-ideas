// Runs in a worker, so the page stays responsive while the model loads and runs.
// Turns a search query into a vector with the small MiniLM model in site/model/.
// The tokenizer must give the same ids as Tokenizer in scripts/semantic_lib.py,
// because the idea vectors were made there.

import * as ort from '../vendor/ort/ort.wasm.min.mjs';

const BOS = 0, EOS = 2, UNK = 3;
const MAX_TOKENS = 128;
const INVISIBLE = /[\u0591-\u05c7\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;
const ACCENTED = /[\u00c0-\u024f]/g;

let session = null;
let vocab = null;                              // { ids: Map token -> id, scores, maxLen, unkScore }

function words(text) {
  return String(text).normalize('NFKC').replace(INVISIBLE, '')
    .replace(ACCENTED, (ch) => ch.normalize('NFD')[0])
    .replace(/\s+/g, ' ').trim().split(' ');
}

/** The ids of the best-scoring split of one word (Viterbi over the unigram vocabulary). */
function encodeWord(word) {
  const chars = Array.from(`\u2581${word}`);
  const n = chars.length;
  const best = new Float64Array(n + 1).fill(-Infinity);
  const backStart = new Int32Array(n + 1);
  const backId = new Int32Array(n + 1).fill(UNK);
  best[0] = 0;
  for (let start = 0; start < n; start++) {
    if (best[start] === -Infinity) continue;
    let single = false;
    let piece = '';
    const last = Math.min(n, start + vocab.maxLen);
    for (let end = start + 1; end <= last; end++) {
      piece += chars[end - 1];
      const id = vocab.ids.get(piece);
      if (id === undefined || id <= UNK) continue;
      if (end === start + 1) single = true;
      const score = best[start] + vocab.scores[id];
      if (score > best[end]) { best[end] = score; backStart[end] = start; backId[end] = id; }
    }
    if (!single) {
      const score = best[start] + vocab.unkScore;
      if (score > best[start + 1]) { best[start + 1] = score; backStart[start + 1] = start; backId[start + 1] = UNK; }
    }
  }
  const out = [];
  for (let at = n; at > 0; at = backStart[at]) {
    // Unknown characters that touch each other become one <unk>.
    if (!(backId[at] === UNK && out.length && out[out.length - 1] === UNK)) out.push(backId[at]);
  }
  return out.reverse();
}

function encode(text) {
  const ids = [];
  for (const word of words(text)) if (word) ids.push(...encodeWord(word));
  return [BOS, ...ids.slice(0, MAX_TOKENS - 2), EOS];
}

async function fetchWithProgress(url, expected) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const total = expected || Number(res.headers.get('Content-Length')) || 0;
  if (!res.body || !total) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader();
  const chunks = [];
  let loaded = 0;
  let shown = -1;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    const percent = Math.min(99, Math.floor((loaded / total) * 100));
    if (percent !== shown) { shown = percent; postMessage({ type: 'progress', percent }); }
  }
  const out = new Uint8Array(loaded);
  let at = 0;
  for (const c of chunks) { out.set(c, at); at += c.length; }
  return out;
}

async function init({ modelUrl, vocabUrl, wasmUrl, modelBytes }) {
  const started = performance.now();
  ort.env.wasm.wasmPaths = wasmUrl;
  // More threads need cross-origin isolation headers, which GitHub Pages does not send.
  ort.env.wasm.numThreads = 1;
  const [data, model] = await Promise.all([
    fetch(vocabUrl).then((r) => { if (!r.ok) throw new Error(`${vocabUrl}: ${r.status}`); return r.json(); }),
    fetchWithProgress(modelUrl, modelBytes),
  ]);
  vocab = {
    ids: new Map(data.tokens.map((t, i) => [t, i])),
    scores: data.scores,
    maxLen: Math.max(...data.tokens.map((t) => Array.from(t).length)),
    unkScore: data.min_score - 10,
  };
  session = await ort.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  await embed('שלום');                          // the first run is slow, so it happens before the first real query
  postMessage({ type: 'ready', ms: Math.round(performance.now() - started) });
}

async function embed(text) {
  const ids = encode(text);
  const n = ids.length;
  const shape = [1, n];
  const out = await session.run({
    input_ids: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), shape),
    attention_mask: new ort.Tensor('int64', new BigInt64Array(n).fill(1n), shape),
    token_type_ids: new ort.Tensor('int64', new BigInt64Array(n), shape),
  });
  const hidden = out.last_hidden_state;
  const dim = hidden.dims[2];
  const vector = new Float32Array(dim);
  for (let t = 0; t < n; t++) for (let d = 0; d < dim; d++) vector[d] += hidden.data[t * dim + d];
  let norm = 0;
  for (let d = 0; d < dim; d++) norm += vector[d] * vector[d];
  norm = Math.sqrt(norm) || 1;
  for (let d = 0; d < dim; d++) vector[d] /= norm;
  return { vector, ids };
}

// One message at a time: ONNX Runtime does not run two calls of one session together.
let queue = Promise.resolve();
onmessage = (e) => {
  const msg = e.data;
  queue = queue.then(async () => {
    try {
      if (msg.type === 'init') await init(msg);
      else if (msg.type === 'embed') {
        const started = performance.now();
        const { vector, ids } = await embed(msg.text);
        postMessage({ type: 'vector', id: msg.id, vector, ids, ms: performance.now() - started }, [vector.buffer]);
      }
    } catch (err) {
      postMessage({ type: 'error', id: msg.id, message: String((err && err.message) || err) });
    }
  });
};
