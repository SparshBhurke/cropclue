"""Build a fresh optional Chroma index for a local document library."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from backend.retrieval import DATA, DOCUMENTS, GUIDES


def main():
    from langchain_chroma import Chroma
    from langchain_community.embeddings import HuggingFaceEmbeddings
    from langchain_core.documents import Document

    dest = DATA / "vector_store"
    if dest.exists() and any(dest.iterdir()):
        raise SystemExit(f"Index directory already contains files. Move the existing index before rebuilding: {dest}")
    docs = [Document(page_content=p.read_text(encoding="utf-8-sig"),
                     metadata={"source":p.name,"folder":folder})
            for folder in GUIDES for p in sorted((DOCUMENTS / folder).glob("chunk_*.txt"))]
    if not docs:
        raise SystemExit(f"No guide passages found in {DOCUMENTS}")
    embeddings = HuggingFaceEmbeddings(model_name="sentence-transformers/all-MiniLM-L6-v2")
    store = Chroma(persist_directory=str(dest), embedding_function=embeddings)
    for start in range(0, len(docs), 100):
        store.add_documents(docs[start:start+100])
    print(f"Indexed {len(docs)} passages in {dest}")


if __name__ == "__main__":
    main()
