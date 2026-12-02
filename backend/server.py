"""Run the field guide with the local Python assessment and document index."""
import json
import math
import os
import sys
from datetime import date
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
from .assessment import OTHER, PARTS, assess_part


def case_from_request(data):
    part = data["part"]
    symptom = data["symptom"]
    if part not in PARTS or symptom not in [*PARTS[part], OTHER]:
        raise ValueError("Choose a plant part and a matching symptom.")
    crop = data["crop"].strip()
    note = data.get("note", "").strip()
    if not 0 < len(crop) <= 80 or len(note) > 1500 or (symptom == OTHER and not note):
        raise ValueError("Add a crop name and describe the change.")
    answers = data.get("answers", [])
    if not isinstance(answers, list) or len(answers) > 2 or any(
        not all(isinstance(a.get(k), str) and len(a[k]) <= 500 for k in ("key","prompt","answer")) for a in answers
    ):
        raise ValueError("Invalid follow-up answers.")
    onset = data.get("onset") or None
    if onset and date.fromisoformat(onset) > date.today():
        raise ValueError("Choose today or an earlier date.")
    weather = data.get("weather")
    if weather is not None:
        if not isinstance(weather, dict) or not all(
            type(weather.get(k)) in (int, float) and math.isfinite(weather[k]) for k in ("rain", "high", "humidity")
        ):
            raise ValueError("Invalid weather observation.")
        weather = {k:weather[k] for k in ("rain", "high", "humidity")}
    return {"plant_part":part, "symptom": f"{part} — {symptom}. {note}", "crop":crop,
            "answers":answers, "onset":onset, "weather":weather, "stage":"Unsure"}


class Guide(SimpleHTTPRequestHandler):
    def reply(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if urlsplit(self.path).path == "/runtime.json":
            self.reply({"python":True})
        else:
            super().do_GET()

    def do_POST(self):
        if self.path != "/api/assess":
            return self.reply({"error":"Unknown route"}, 404)
        if self.headers.get_content_type() != "application/json":
            return self.reply({"error":"JSON required"}, 415)
        if self.headers.get("Origin") and urlsplit(self.headers["Origin"]).netloc != self.headers.get("Host"):
            return self.reply({"error":"Invalid origin"}, 403)
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 < size <= 16384:
                raise ValueError("Observation exceeds the size limit.")
            case = case_from_request(json.loads(self.rfile.read(size)))
        except (ValueError, KeyError, TypeError, AttributeError):
            return self.reply({"error":"Check the crop, symptom and observation details."}, 400)
        try:
            self.reply(assess_part(case))
        except Exception:
            self.reply({"error":"The local field guides could not be loaded. Please try again."}, 503)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else int(os.environ.get("PORT", "8784"))
    host = os.environ.get("HOST", "127.0.0.1")
    with ThreadingHTTPServer((host, port), partial(Guide, directory=str(HERE.parent / "frontend"))) as http:
        print(f"Field guide on http://{host}:{http.server_port}", flush=True)
        http.serve_forever()
