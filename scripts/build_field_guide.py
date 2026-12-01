"""Compile the published site's guided checks from the same Python rules as the local app."""
import json
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from backend.assessment import PARTS, OTHER, assess_part


def build():
    # A general, reproducible field guide uses the local rules and does not call a cloud model.
    for name in ("GEMINI_API_KEY", "GOOGLE_API_KEY"):
        os.environ.pop(name, None)
    nodes = []
    ids = {}

    def visit(case):
        result = assess_part(case)
        question = result["question"]
        # Publish field checks and their supporting quotes, keeping the full document library local.
        citations = []
        for cause in result["causes"]:
            source = next(s for s in result["sources"] if s["id"] == cause["source"])
            citations.append(dict(source, text=cause["quote"]))
        record = {k:result[k] for k in ("action","gap","causes","question")}
        record["sources"] = citations
        if question:
            record["next"] = {answer:visit(dict(case, answers=[*case["answers"],
                              {"key":question["key"], "prompt":question["prompt"], "answer":answer}]))
                              for answer in question["options"]}
        key = json.dumps(record, sort_keys=True)
        if key not in ids:
            ids[key] = len(nodes)
            nodes.append(record)
        return ids[key]

    roots = {part:{s:visit({"plant_part":part,"crop":"Crop","symptom":f"{part} — {s}.","answers":[]})
                   for s in [*symptoms, OTHER]} for part,symptoms in PARTS.items()}
    target = HERE.parent / "frontend" / "checks.json"
    target.write_text(json.dumps({"parts":roots,"nodes":nodes},ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print(f"Compiled {sum(map(len,roots.values()))} symptom paths into {len(nodes)} field checks.")


if __name__ == "__main__":
    build()
