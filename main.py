from fastapi import FastAPI, UploadFile, File, HTTPException, Query
import shutil
from pathlib import Path
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from document_management import VectorStoreNotReadyError, create_vector_store
from chatbot import ask_question

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "documents"
STATIC_DIR = BASE_DIR / "static"

app = FastAPI(title="Document AI", description="Ask questions about your PDF documents.")
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

@app.get("/")
def home():
    return FileResponse(STATIC_DIR / "index.html")

@app.post("/upload")
def upload_docs(file: UploadFile = File(...)):

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Only PDF files are allowed")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    file_path = UPLOAD_DIR / Path(file.filename).name

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    create_vector_store()

    return {"message": "PDF uploaded successfully"}


@app.get("/chatbot")
def rag_chatbot(question: str = Query(...)):
    try:
        response = ask_question(question)
    except VectorStoreNotReadyError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    return {
        "Question":question,
        "Ai_Response":response
    }