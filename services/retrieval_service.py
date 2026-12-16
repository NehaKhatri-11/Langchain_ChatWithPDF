from services.embedding_service import vector_store

# ==========================================
# Retrieve relevant chunks
# ==========================================

def retrieve_chunks(question, session_id, top_k=5):

    # Create LangChain retriever
    retriever = vector_store.as_retriever(
        search_type="similarity",
        search_kwargs={
            "k": top_k,
            "filter": {
                "session_id": session_id
            }
        }
    )

    # Retrieve matching documents
    documents = retriever.invoke(question)

    # Convert LangChain Documents into
    # the dictionary format used by our routers

    retrieved_chunks = []

    for document in documents:

        retrieved_chunks.append({
            "text": document.page_content,
            "filename": document.metadata["filename"],
            "doc_id": document.metadata["doc_id"],
            "chunk_index": document.metadata["chunk_index"]
        })

    return retrieved_chunks
