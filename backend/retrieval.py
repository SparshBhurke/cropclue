"""Local guide retrieval and dated, location-specific weather evidence."""
import math
import re
from collections import Counter
import os
from functools import lru_cache
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DATA = Path(os.environ.get("AGRICULTURE_DATA_DIR", ROOT))
DOCUMENTS = DATA / "Documents"
if not DOCUMENTS.is_dir():
    DOCUMENTS = ROOT / "examples" / "guide-excerpts"
GUIDES = {"Crop_health": "Diagnostic field guide", "Soil_fertilizer": "Soil and fertilizer guide"}
STOP = set("a an and are as at by can crop for from has in is it my of on or that the to with".split())


def tokens(text):
    return [word.rstrip("s") for word in re.findall(r"[a-z]{2,}", text.lower()) if word not in STOP]


@lru_cache(maxsize=1)
def passages():
    rows = []
    frequency = Counter()
    for folder in GUIDES:
        for file in sorted((DOCUMENTS / folder).glob("chunk_*.txt")):
            body = " ".join(file.read_text(encoding="utf-8-sig", errors="replace").split())
            counts = Counter(tokens(body))
            if counts:
                rows.append((folder, file.name, body, counts))
                frequency.update(counts.keys())
    return rows, frequency


@lru_cache(maxsize=1)
def vector_search():
    from huggingface_hub import snapshot_download
    from langchain_chroma import Chroma
    from langchain_community.embeddings import HuggingFaceEmbeddings

    if not (DATA / "vector_store" / "chroma.sqlite3").is_file():
        raise FileNotFoundError("Vector index unavailable")
    model = snapshot_download("sentence-transformers/all-MiniLM-L6-v2", local_files_only=True)
    embedder = HuggingFaceEmbeddings(model_name=model, model_kwargs={"device": "cpu"})
    return Chroma(persist_directory=str(DATA / "vector_store"), embedding_function=embedder)


def retrieve(query):
    rows, frequency = passages()
    terms = set(tokens(query))
    ranked = {folder: [] for folder in GUIDES}
    for folder, name, body, counts in rows:
        score = sum(math.log1p(len(rows) / frequency[t]) * counts[t] / (counts[t] + 1)
                    for t in terms.intersection(counts))
        if score:
            ranked[folder].append((score, name, body))
    evidence = []
    mode = "Semantic and keyword search"
    try:
        store = vector_search()
        semantic = {folder: store.similarity_search_with_score(query, k=2, filter={"folder": folder})
                    for folder in GUIDES}
    except Exception:
        semantic = {}
        mode = "Local keyword search"
    for folder in GUIDES:
        candidates = [(doc.metadata.get("source", "Passage"), " ".join(doc.page_content.split()))
                      for doc, distance in semantic.get(folder, []) if 1 - distance / 2 >= 0.40]
        candidates.extend((name, body) for _, name, body in sorted(ranked[folder], reverse=True)[:3])
        seen = set()
        for name, body in candidates:
            if name not in seen:
                evidence.append({"id": f"S{len(evidence)+1}", "guide": GUIDES[folder],
                                 "file": name, "text": body[:2400]})
                seen.add(name)
    return evidence, mode
