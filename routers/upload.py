import uuid
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, HTTPException

from services.pdf_service import extract_text
from services.chunk_service import split_text
from services.embedding_service import store_embeddings

router = APIRouter()

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)


@router.post("/upload/")
async def upload_pdfs(files: list[UploadFile] = File(...)):

    if not files:
        raise HTTPException(
            status_code=400,
            detail="Please upload at least one PDF."
        )

    # Validate all files before processing
    for file in files:
        if not file.filename or not file.filename.lower().endswith(".pdf"):
            raise HTTPException(
                status_code=400,
                detail="Only PDF files are allowed."
            )

    # One session ID for all PDFs in this upload batch
    session_id = str(uuid.uuid4())

    uploaded_documents = []

    for file in files:
        doc_id = str(uuid.uuid4())

        # Keep only the filename, not any supplied folder path
        filename = Path(file.filename).name
        file_path = UPLOAD_DIR / f"{doc_id}_{filename}"

        try:
            # Save PDF
            file_content = await file.read()
            file_path.write_bytes(file_content)

            # Extract text and create chunks
            extracted_text = extract_text(str(file_path))

            if not extracted_text.strip():
                raise ValueError("No readable text found in this PDF.")

            chunks = split_text(extracted_text)

            # Store chunks with the shared session ID
            store_embeddings(
                chunks=chunks,
                doc_id=doc_id,
                filename=filename,
                session_id=session_id
            )

            uploaded_documents.append({
                "doc_id": doc_id,
                "filename": filename,
                "total_chunks": len(chunks)
            })

        except Exception as error:
            raise HTTPException(
                status_code=500,
                detail=f"Error processing {filename}: {str(error)}"
            )

    return {
        "message": "PDFs uploaded successfully!",
        "session_id": session_id,
        "documents": uploaded_documents
    }
