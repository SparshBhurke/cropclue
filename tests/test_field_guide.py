import json
import os
import subprocess
import sys
import threading
import unittest
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch
from urllib.request import Request, urlopen

from backend.server import Guide
from backend.assessment import assess_part

FRONTEND = Path(__file__).resolve().parents[1] / "frontend"


class FieldGuideTests(unittest.TestCase):
    def test_hosted_startup(self):
        env = {**os.environ, "HOST":"0.0.0.0", "PORT":"0",
               "GEMINI_API_KEY":"", "GOOGLE_API_KEY":""}
        process = subprocess.Popen([sys.executable, "-m", "backend.server"],
                                   cwd=FRONTEND.parent, env=env,
                                   stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        timeout = threading.Timer(10, process.kill)
        timeout.start()
        try:
            startup = process.stdout.readline().strip()
            self.assertTrue(startup.startswith("Field guide on http://0.0.0.0:"), startup)
            port = int(startup.rsplit(":", 1)[1])
            with urlopen(f"http://127.0.0.1:{port}/runtime.json", timeout=5) as response:
                self.assertTrue(json.load(response)["python"])
        finally:
            timeout.cancel()
            process.terminate()
            process.communicate(timeout=5)

    def test_leaf_citation(self):
        case = {"plant_part":"Leaf", "crop":"Wheat", "symptom":"Older leaves are evenly yellow",
                "answers":[]}
        with patch.dict(os.environ, {"GEMINI_API_KEY":"", "GOOGLE_API_KEY":""}):
            result = assess_part(case)
        cause = result["causes"][0]
        source = next(s for s in result["sources"] if s["id"] == cause["source"])
        self.assertIn("nitrogen", cause["name"])
        self.assertIn(cause["quote"], source["text"])

    def test_api_and_frontend(self):
        handler = partial(Guide, directory=str(FRONTEND))
        with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
            worker = threading.Thread(target=server.serve_forever, daemon=True)
            worker.start()
            base = f"http://127.0.0.1:{server.server_port}"
            try:
                with urlopen(base+"/") as response:
                    self.assertIn(b"field-guide.js", response.read())
                with urlopen(base+"/runtime.json") as response:
                    self.assertTrue(json.load(response)["python"])
                data = {"part":"Fruit","crop":"Tomato","symptom":"Cracking","answers":[]}
                request = Request(base+"/api/assess", data=json.dumps(data).encode(),
                                  headers={"Content-Type":"application/json"})
                with patch.dict(os.environ, {"GEMINI_API_KEY":"", "GOOGLE_API_KEY":""}), urlopen(request) as response:
                    result = json.load(response)
                self.assertEqual(result["question"]["key"], "spread")
                self.assertIn("fruit", result["action"])
            finally:
                server.shutdown()
                worker.join()

    def test_compiled_choices(self):
        guide = json.loads((FRONTEND/"checks.json").read_text(encoding="utf-8"))
        nodes = guide["nodes"]
        for node in nodes:
            if node["question"]:
                self.assertEqual(set(node["next"]),set(node["question"]["options"]))
                self.assertTrue(all(0 <= i < len(nodes) for i in node["next"].values()))
