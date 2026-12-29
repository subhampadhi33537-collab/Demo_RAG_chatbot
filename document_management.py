from pathlib import Path
from langchain_community.vectorstores import FAISS
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import DirectoryLoader, PyPDFLoader
from langchain_huggingface import HuggingFaceEmbeddings
from config import setting

api_key=setting.hf_api_key
BASE_DIR = Path(__file__).resolve().parent

emb_model = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)

loader = DirectoryLoader(
    path=str(BASE_DIR / "documents"),
    glob="*.pdf",
    loader_cls=PyPDFLoader
)

splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=200
)

_vector_store: FAISS | None = None


class VectorStoreNotReadyError(RuntimeError):
    pass


def get_vector_store() -> FAISS:
    if _vector_store is None:
        raise VectorStoreNotReadyError("Upload a PDF before asking questions.")
    return _vector_store


def create_vector_store():
    global _vector_store

    docs = loader.load()
    chunks = splitter.split_documents(docs)

    _vector_store = FAISS.from_documents(chunks, emb_model)

    _vector_store.save_local(str(BASE_DIR / "faiss_index"))

    return _vector_store