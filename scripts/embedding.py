"""Baseline for eval/versus.ts: a multilingual embedding model picks the closest of the three written options.
Needs: pip install onnxruntime tokenizers numpy, and multilingual-e5-small (int8 ONNX) in E5_DIR. Usage: node scripts/versus.mjs --list | python scripts/embedding.py"""
import json, os, sys
from pathlib import Path
import numpy as np, onnxruntime as ort
from tokenizers import Tokenizer

d = Path(os.environ["E5_DIR"])
tok, net = Tokenizer.from_file(str(d / "tokenizer.json")), ort.InferenceSession(str(d / "model_quantized.onnx"))
names = {i.name for i in net.get_inputs()}

def vec(text):
    e = tok.encode("query: " + text)
    feed = {"input_ids": [e.ids], "attention_mask": [e.attention_mask], "token_type_ids": [[0] * len(e.ids)]}
    out = net.run(None, {k: np.array(v, dtype=np.int64) for k, v in feed.items() if k in names})[0][0]
    v = out.mean(0)
    return v / np.linalg.norm(v)

data = json.load(sys.stdin)
answers = {a["id"]: bool(max(range(len(a["options"])), key=lambda i: float(vec(a["said"]) @ vec(a["options"][i]["text"]))) == a["correct"]) for a in data["answers"]}
# Drafts: how close is each one to the approved script it replaces?
drafts = {c["id"]: round(float(vec(c["script"]) @ vec(c["approved"])), 4) for c in data["drafts"]}
Path("eval/embedding.json").write_text(json.dumps(answers, indent=1) + "\n")
Path("eval/similarity.json").write_text(json.dumps(drafts, indent=1) + "\n")
print("written")
