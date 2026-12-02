# CropClue

**[Open the live CropClue app](https://cropclue.onrender.com)** — no ChatGPT account required. Desktop browser release; Android is not ready.

A crop field guide for desktop browsers. Select a part of the plant illustration, describe a symptom, and receive a field check with supporting guide passages when available. Follow-up questions refine the check. Saved cases stay in the current browser. Optional weather uses the town you select with Open-Meteo.

## Research status

CropClue is an academic research prototype. Its guided checks cover a limited set of symptoms and have not been validated for diagnostic accuracy. Static hosting uses predefined checks. The Python backend, locally or on Render, supports document retrieval and optional Gemini generation. Results require confirmation by a qualified agricultural adviser.

## License and attribution

Original CropClue code and documentation are licensed under the [MIT License](LICENSE), copyright © 2026 Sparsh Bhurke.

The included excerpts from Phil Taylor's *Plantwise Diagnostic Field Guide* (CABI, 2015) remain under CABI's Creative Commons Attribution-Noncommercial terms. This includes excerpt files, compiled source quotations, and matching source text in the diagnostic rules. See [third-party notices](THIRD_PARTY_NOTICES.md) for attribution, processing details, and commercial-use restrictions on that material.

## Platform availability

The current release is intended for desktop use. **The Android version is not ready.**

## Deploy on Render

The project is live at **https://cropclue.onrender.com**. Verified on 3 December 2026: homepage, Python runtime, Fruit/Cracking assessment, follow-up answer, and saved-case reopening. These checks establish software behavior, not diagnostic accuracy.

Use the Blueprint below to deploy your own copy.

[Deploy CropClue on Render](https://render.com/deploy?repo=https://github.com/SparshBhurke/cropclue)

The repository includes a `render.yaml` Blueprint for one Python web service on the Free compute plan in Singapore. It serves the interface and `/api/assess` from the same origin, using the six included guide excerpts and keyword retrieval. No Gemini key is required for this configuration.

1. Open the deployment link and select your Render workspace.
2. Connect this repository and review the `cropclue` service with the Free plan.
3. Deploy the Blueprint. When Render reports **Live**, open the HTTPS URL shown on the service page.

The Blueprint uses `pip install -r requirements.txt` to build, `python -m backend.server` to start, and `/runtime.json` for its health check. It sets `HOST=0.0.0.0`; the server reads Render's `PORT`. `.python-version` selects Python 3.13. Commits to the linked branch trigger redeployment.

Visitors to the Render URL do not need a ChatGPT account. Render's Free web services can sleep after 15 minutes without traffic, so the first request after inactivity can take about a minute. Saved cases remain in each browser and are separate for each website address. See [Render's Free service documentation](https://render.com/docs/free).

To verify a deployment, open `/runtime.json` and confirm it returns `{"python": true}`, then submit **Fruit**, **Cracking**, **Tomato** and answer **A patch of plants**. Only share the service URL after this check succeeds.

The earlier [ChatGPT-hosted static demonstration](https://cropclue.unitedcuckoo8.chatgpt.site) remains a separate preview with its own access settings. It uses compiled checks rather than the Python API.

## Run locally on your computer

From the repository root with Python 3.10 or later:

```sh
python -m backend.server
```

Keep the Python server running and open [the local field guide](http://127.0.0.1:8784) in a browser on that same computer. The address `127.0.0.1` always refers to the device opening the link.

To choose another port, run `python -m backend.server 8785`. The command-line port overrides `PORT`. The standard-library server defaults to loopback (`127.0.0.1`), while `HOST` can change its bind address for hosting. No API key or package installation is needed for keyword retrieval.

For a first check, choose **Fruit**, **Cracking**, and enter **Tomato**. Select **A patch of plants** to see how the next observation changes. Open **Saved cases** to revisit it.

## Document retrieval and models

The clone includes six short excerpt files from the project's existing *Diagnostic field guide* passages. They support a small set of leaf and water-stress observations. For the full collection, set `AGRICULTURE_DATA_DIR` to your local agriculture project directory before starting the server. On PowerShell:

```powershell
$env:AGRICULTURE_DATA_DIR = 'C:\path\to\Agriculture'
python -m backend.server
```

The directory can contain `Documents/Crop_health/chunk_*.txt`, `Documents/Soil_fertilizer/chunk_*.txt`, and a compatible `vector_store/`. Keyword search reads the text directly. For optional semantic search, run `python -m pip install -r requirements-optional.txt`. Run `python scripts/build_index.py` to build a fresh index and cache the MiniLM embedding model. The first model download requires internet access. Move an existing index aside before rebuilding.

To use optional cloud assessment, set `GEMINI_API_KEY` in your environment. With a configured key, the local backend can send the assessment details and retrieved passages to Gemini. `.env.example` lists the supported settings. The server reads shell environment variables.

## Static hosting

Serve `frontend/` over HTTP to use the compiled guided checks on a static host:

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory frontend
```

The static guide follows the selected symptom and follow-up answers. The Python API additionally uses free-text observations and retrieves from the available library. Regenerate the static checks from the configured guide collection with `python scripts/build_field_guide.py`. Weather needs internet access in either mode.

## Development

- `frontend/` contains the interface, interactive plant illustration, and compiled checks.
- `backend/` contains the HTTP API, part-specific assessments, diagnostic rules, and evidence retrieval.
- `scripts/` contains the optional index builder and the static guide compiler.
- `examples/guide-excerpts/` contains the small starter library. Filenames retain the source identifiers used in citations.
- `tests/` covers assessments, citations, and the local HTTP entry point.

Run tests from the repository root:

```sh
python -m unittest discover -s tests -v
```
