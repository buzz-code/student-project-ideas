#!/usr/bin/env python3
"""One-time tool: make the small Hebrew + English copy of the search model in site/model/.

The original model spends 96 MB of its 118 MB on word vectors for 250,000 tokens
of about 100 languages. This tool keeps only the tokens that Hebrew and English
text uses, so the browser downloads about a quarter of the file. The transformer
layers are not changed, so for Hebrew and English text the result is the same
vector that the full model gives.

Run it again only to change the model or the kept tokens. It needs the packages
onnx, numpy and (for the self-check) tokenizers and onnxruntime.

  python3 scripts/make_model.py SOURCE_DIR [WORD_LIST ...]

SOURCE_DIR holds tokenizer.json and onnx/model_quantized.onnx from
https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2. Each WORD_LIST is a text
file with one word at the start of each line; the tokens of these words are kept.
"""
import json
import sys
from pathlib import Path

import numpy as np
import onnx
from onnx import numpy_helper

from ideas_lib import read_ideas
from semantic_lib import MODEL_DIR, MODEL_ONNX, VOCAB_JSON, Tokenizer

EMBEDDING = "embeddings.word_embeddings.weight_quantized"
SPECIAL = 4                                    # <s> <pad> </s> <unk>


def allowed(token):
    return all(c == "\u2581" or " " <= c <= "~" or "\u0590" <= c <= "\u05ff"
               or "\u2000" <= c <= "\u206f" or c in "₪°×÷€£«»·" for c in token)


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    src = Path(sys.argv[1])
    full = json.loads((src / "tokenizer.json").read_text(encoding="utf-8"))
    vocab = full["model"]["vocab"]
    candidates = [i for i, (tok, _) in enumerate(vocab) if i >= SPECIAL and allowed(tok)]

    # Step 1: a tokenizer over every candidate token finds the tokens that real text uses.
    wide = {"tokens": [vocab[i][0] for i in range(SPECIAL)] + [vocab[i][0] for i in candidates],
            "scores": [0.0] * SPECIAL + [vocab[i][1] for i in candidates],
            "min_score": min(s for _, s in vocab[SPECIAL:-1])}
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    VOCAB_JSON.write_text(json.dumps(wide, ensure_ascii=False), encoding="utf-8")
    tok = Tokenizer()
    used = set()

    def feed(text):
        for word in tok.words(text):
            if word:
                used.update(tok.encode_word(word))

    for path in sys.argv[2:]:
        for line in Path(path).read_text(encoding="utf-8").splitlines():
            word = line.split(" ")[0].strip()
            if word:
                for form in (word, word.capitalize(), word.upper()):
                    feed(form)
    for _, _, idea, _ in read_ideas():
        if idea:
            feed(json.dumps(idea, ensure_ascii=False).replace('"', " "))

    keep = []
    for n, i in enumerate(candidates):
        token = vocab[i][0]
        plain = token.replace("\u2581", "")
        hebrew = any("\u0590" <= c <= "\u05ff" for c in token)
        # Every Hebrew token and every short token stays, so any Hebrew or
        # English word still splits into known pieces.
        if hebrew or len(plain) <= 2 or (n + SPECIAL) in used:
            keep.append(i)
    old_ids = list(range(SPECIAL)) + keep
    small = {"tokens": [vocab[i][0] for i in old_ids],
             "scores": [0.0] * SPECIAL + [round(vocab[i][1], 4) for i in keep],
             "min_score": wide["min_score"],
             "source": "Xenova/paraphrase-multilingual-MiniLM-L12-v2, onnx/model_quantized.onnx"}
    VOCAB_JSON.write_text(json.dumps(small, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # Step 2: keep only these rows of the word-vector table.
    model = onnx.load(str(src / "onnx" / "model_quantized.onnx"))
    for init in model.graph.initializer:
        if init.name == EMBEDDING:
            table = numpy_helper.to_array(init)
            init.CopyFrom(numpy_helper.from_array(np.ascontiguousarray(table[old_ids]), EMBEDDING))
            break
    else:
        raise SystemExit(f"{EMBEDDING} is not in the model")
    onnx.save(model, str(MODEL_ONNX))
    print(f"kept {len(old_ids)} of {len(vocab)} tokens")
    print(f"{MODEL_ONNX.name}: {MODEL_ONNX.stat().st_size / 1e6:.1f} MB, vocab.json: {VOCAB_JSON.stat().st_size / 1e6:.2f} MB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
