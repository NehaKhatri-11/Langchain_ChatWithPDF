from operator import itemgetter

from langchain_core.runnables import (
    RunnableLambda,
)
from langchain_core.output_parsers import StrOutputParser

from services.embedding_service import vector_store
from services.llm_service import llm, prompt


# ==========================================
# 1. Format Retrieved Documents
# ==========================================

def format_docs(documents):

    if not documents:
        raise ValueError(
            "No relevant content found in these PDFs"
        )

    context_parts = []

    for document in documents:

        filename = document.metadata.get(
            "filename", "Unknown PDF"
        )

        context_parts.append(
            f"Source PDF: {filename}\n"
            f"Content: {document.page_content}"
        )

    return "\n\n".join(context_parts)


# ==========================================
# 2. Create RAG Chain
# ==========================================

def create_rag_chain(session_id, top_k=5):

    retriever = vector_store.as_retriever(
        search_type="similarity",
        search_kwargs={
            "k": top_k,
            "filter": {
                "session_id": session_id
            }
        }
    )

    rag_chain = (

        {
            "context": (
                itemgetter("question")
                | retriever
                | RunnableLambda(format_docs)
            ),

            "question": itemgetter("question")
        }

        | prompt
        | llm
        | StrOutputParser()

    )

    return rag_chain
