# Document AI

A FastAPI RAG chatbot with a responsive browser interface for uploading PDFs and asking questions about their contents.

## Run locally

From this directory, install dependencies and start the server:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:GROQ_API_KEY = "your-groq-api-key"
python -m uvicorn main:app --reload
```

Open `http://127.0.0.1:8000`. Upload a PDF, wait for indexing to finish, and ask a question. The chat API and interactive UI are served by the same FastAPI app.

## Deploy to Render

1. Push this repository to GitHub.
2. In Render, create a **Blueprint** using the `render.yaml` at the repository root (or create a Python web service from this directory).
3. Set the `GROQ_API_KEY` environment variable in the Render dashboard.
4. Deploy. Render installs `requirements.txt` and starts the app with Uvicorn; the UI is available at the service URL.

The service needs outbound access to download the sentence-transformer model the first time it indexes a PDF. Uploaded files and generated indexes are stored on the service filesystem; on Render's free plan, that filesystem is ephemeral and uploaded documents are not guaranteed to survive a restart or redeploy.
