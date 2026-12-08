"""Tokenizer and embedding helpers for the semantic search (see docs/SPEC.md, section 9).

The tokenizer is a small copy of the SentencePiece unigram tokenizer of
paraphrase-multilingual-MiniLM-L12-v2. site/js/semantic.js holds the same algorithm, and both
read site/model/vocab.json, so a query in the browser and an idea at build time
get the same token ids.
"""
import json
import re
import unicodedata

from ideas_lib import ROOT

MODEL_DIR = ROOT / "site" / "model"
VOCAB_JSON = MODEL_DIR / "vocab.json"
MODEL_ONNX = MODEL_DIR / "minilm-he-en.int8.onnx"

BOS, PAD, EOS, UNK = 0, 1, 2, 3
DIM = 384
MAX_TOKENS = 128
# Niqqud is dropped because NFKC orders the marks differently from SentencePiece.
# Zero-width and direction marks carry no meaning for the model.
INVISIBLE_RE = re.compile("[\u0591-\u05c7\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]")
SPACE_RE = re.compile(r"\s+")
# The kept vocabulary has no accented Latin letters, so an accented letter is read as its base letter.
ACCENTED_RE = re.compile("[\u00c0-\u024f]")


class Tokenizer:
    def __init__(self, path=VOCAB_JSON):
        data = json.loads(path.read_text(encoding="utf-8"))
        self.tokens = data["tokens"]
        self.scores = data["scores"]
        self.ids = {t: i for i, t in enumerate(self.tokens)}
        self.max_len = max(len(t) for t in self.tokens)
        # SentencePiece gives an unknown character a score below every real token.
        self.unk_score = data["min_score"] - 10.0

    def words(self, text):
        text = INVISIBLE_RE.sub("", unicodedata.normalize("NFKC", str(text)))
        text = ACCENTED_RE.sub(lambda m: unicodedata.normalize("NFD", m.group())[0], text)
        return SPACE_RE.sub(" ", text).strip().split(" ")

    def encode_word(self, word):
        """Return the ids of the best-scoring split of one word (Viterbi)."""
        piece = "\u2581" + word
        n = len(piece)
        best = [float("-inf")] * (n + 1)
        back = [(0, UNK)] * (n + 1)
        best[0] = 0.0
        for start in range(n):
            if best[start] == float("-inf"):
                continue
            found_single = False
            for end in range(start + 1, min(n, start + self.max_len) + 1):
                tid = self.ids.get(piece[start:end])
                if tid is None or tid <= UNK:
                    continue
                if end == start + 1:
                    found_single = True
                score = best[start] + self.scores[tid]
                if score > best[end]:
                    best[end] = score
                    back[end] = (start, tid)
            if not found_single:
                score = best[start] + self.unk_score
                if score > best[start + 1]:
                    best[start + 1] = score
                    back[start + 1] = (start, UNK)
        out = []
        at = n
        while at > 0:
            start, tid = back[at]
            # Unknown characters that touch each other become one <unk>.
            if not (tid == UNK and out and out[-1] == UNK):
                out.append(tid)
            at = start
        out.reverse()
        return out

    def encode(self, text, max_tokens=MAX_TOKENS):
        ids = []
        for word in self.words(text):
            if word:
                ids += self.encode_word(word)
        return [BOS] + ids[:max_tokens - 2] + [EOS]


def passage_text(idea, tags, domain_label):
    """The text of one idea that the model reads.

    The model was trained on short sentences, and in a test on this catalog the
    short text (title, tagline, tags, domain) found more of the right ideas than
    the full description. The English domain key helps English queries.
    """
    names = list(tags) + [domain_label, idea["domain"].replace("-", " ")]
    return f"{idea['title'].strip()}. {idea['tagline'].strip()} {', '.join(n for n in names if n)}"


class Embedder:
    """Runs the pruned ONNX model. Needs the numpy and onnxruntime packages."""

    def __init__(self):
        import numpy
        import onnxruntime
        self.np = numpy
        options = onnxruntime.SessionOptions()
        options.log_severity_level = 3
        self.session = onnxruntime.InferenceSession(str(MODEL_ONNX), options, providers=["CPUExecutionProvider"])
        self.tokenizer = Tokenizer()

    def embed(self, texts, batch=1):
        """Return one unit vector (float32, DIM values) per text.

        The int8 model picks its number ranges per batch, so a text gets a
        slightly different vector in a batch. One text per run matches what the
        browser does with a query.
        """
        np = self.np
        encoded = [self.tokenizer.encode(t) for t in texts]
        out = np.zeros((len(texts), DIM), dtype=np.float32)
        # Texts of similar length share a batch, so little padding is computed.
        order = sorted(range(len(texts)), key=lambda i: len(encoded[i]))
        for at in range(0, len(order), batch):
            rows = order[at:at + batch]
            width = max(len(encoded[i]) for i in rows)
            ids = np.full((len(rows), width), PAD, dtype=np.int64)
            mask = np.zeros((len(rows), width), dtype=np.int64)
            for r, i in enumerate(rows):
                ids[r, :len(encoded[i])] = encoded[i]
                mask[r, :len(encoded[i])] = 1
            hidden = self.session.run(None, {"input_ids": ids, "attention_mask": mask,
                                             "token_type_ids": np.zeros_like(ids)})[0]
            m = mask[:, :, None].astype(np.float32)
            mean = (hidden * m).sum(axis=1) / m.sum(axis=1)
            out[rows] = mean / np.linalg.norm(mean, axis=1, keepdims=True)
        return out
