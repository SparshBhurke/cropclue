import os

from .diagnosis import assess, cloud_assessment, question
from .retrieval import retrieve

PARTS = {
    "Leaf": ["Yellowing", "Dark spots", "Curled edges", "Holes", "Wilting"],
    "Stem": ["Cracking", "Discolouration", "Soft tissue", "Bent or broken stem"],
    "Fruit": ["Sunken patches", "Cracking", "Uneven colour", "Soft tissue", "Surface marks"],
    "Roots": ["Swelling", "Discolouration", "Missing fine roots", "Soft tissue"],
    "Whole plant": ["Wilting", "Stunted growth", "Yellowing", "Uneven growth"],
}
OTHER = "Something else"


def assess_part(case):
    part = case.get("plant_part")
    if part not in ("Fruit", "Roots", "Stem"):
        return assess(case)
    # Leaf-specific diagnostic rules would ask about leaf veins for spots on fruit.
    notes = [v["note"] for v in case.get("visits", [])]
    details = [a["answer"] for a in case["answers"]]
    sources, mode = retrieve(" ".join([case["crop"], case["symptom"], *details, *notes]))
    check = {"Fruit": "Compare the surface and firmness of two affected fruits with a healthy fruit at the same ripeness.",
             "Roots": "Compare exposed roots on an affected plant with roots on a nearby healthy plant. Record differences in colour and fine roots.",
             "Stem": "Compare the same section of stem on an affected and a healthy plant. Record where the change starts and ends."}[part]
    result = {"sources": sources, "retrieval": mode, "mode": "Local guide assessment", "causes": [],
              "question": None if case["answers"] else question("spread"), "action": check,
              "gap": "The appearance alone does not establish a cause."}
    if details and details[-1] == "A patch of plants":
        result["action"] += " Include plants at the edge of the patch."
    key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if key and sources:
        try:
            causes, action, gap, follow = cloud_assessment(case, sources, key)
            result.update(causes=causes, action=action, gap=gap, question=follow, mode="Gemini with cited passages")
        except Exception:
            result["mode"] = "Local guide assessment · cloud assessment unavailable or insufficiently supported"
    return result
