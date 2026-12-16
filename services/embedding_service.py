import os

from pathlib import Path
from dotenv import load_dotenv

from langchain_core.embeddings import Embeddings
from langchain_core.documents import Document

from langchain_ollama import OllamaEmbeddings
from langchain_chroma import Chroma


# ==========================================
# 1. Configuration
# ==========================================

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env")

OLLAMA_BASE_URL = os.getenv(
    "OLLAMA_BASE_URL",
    "http://localhost:11434"
)

EMBEDDING_MODEL = os.getenv(
    "EMBEDDING_MODEL",
    "nomic-embed-text:latest"
)


# ==========================================
# 2. Ollama Embedding Model
# ==========================================

base_embeddings = OllamaEmbeddings(
    model=EMBEDDING_MODEL,
    base_url=OLLAMA_BASE_URL
)


# ==========================================
# 3. Preserve Nomic Prefixes
# ==========================================

class NomicEmbeddings(Embeddings):

    def embed_documents(self, texts: list[str]) -> list[list[float]]:

        prefixed_texts = [
            "search_document: " + text
            for text in texts
        ]

        return base_embeddings.embed_documents(
            prefixed_texts
        )

    def embed_query(self, text: str) -> list[float]:

        prefixed_text = "search_query: " + text

        return base_embeddings.embed_query(
            prefixed_text
        )


embeddings = NomicEmbeddings()


# ==========================================
# 4. ChromaDB Vector Store
# ==========================================

vector_store = Chroma(
    collection_name="pdf_documents",
    embedding_function=embeddings,
    persist_directory=str(BASE_DIR / "chroma_db")
)


# ==========================================
# 5. Store PDF Chunks
# ==========================================

def store_embeddings(
    chunks,
    doc_id,
    filename,
    session_id=None
):

    if not chunks:
        raise ValueError("No text chunks provided")

    if session_id is None:
        session_id = doc_id

    documents = []
    ids = []

    for index, chunk in enumerate(chunks):

        documents.append(
            Document(
                page_content=chunk,
                metadata={
                    "doc_id": doc_id,
                    "session_id": session_id,
                    "filename": filename,
                    "chunk_index": index
                }
            )
        )

        ids.append(f"{doc_id}_{index}")

    vector_store.add_documents(
        documents=documents,
        ids=ids
    )

    return len(ids)
