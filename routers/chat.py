import json

from fastapi import (
    APIRouter,
    HTTPException,
    WebSocket,
    WebSocketDisconnect
)
from starlette.concurrency import run_in_threadpool
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from services.rag_chain_service import create_rag_chain


# ==========================================
# Helper: Get Next Streaming Chunk
# ==========================================

def get_next_chunk(answer_generator):

    try:
        return True, next(answer_generator)

    except StopIteration:
        return False, None


# ==========================================
# Router Configuration
# ==========================================

router = APIRouter(
    prefix="/chat",
    tags=["PDF Chat"]
)

class ChatRequest(BaseModel):
    question: str
    session_id: str


# ==========================================
# 1. HTTP - Streaming Response
# ==========================================

@router.post("/")
def chat_with_pdf(request: ChatRequest):

    question = request.question.strip()
    session_id = request.session_id.strip()

    # Validate question
    if not question:
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty"
        )

    # Validate session ID
    if not session_id:
        raise HTTPException(
            status_code=400,
            detail="Session ID is required"
        )

    # Step 1: Create LangChain RAG chain
    try:
        rag_chain = create_rag_chain(
            session_id,
            top_k=5
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"RAG chain creation failed: {str(error)}"
        )

    # Step 2: Stream the generated answer
    def response_generator():

        try:
            for chunk in rag_chain.stream({
                "question": question
            }):

                if chunk:
                    yield chunk

        except Exception as error:

            error_data = json.dumps({
                "error": str(error)
            })

            yield f"\n\n[ERROR] {error_data}"

    return StreamingResponse(
        response_generator(),
        media_type="text/plain",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no"
        }
    )


# ==========================================
# 2. WebSocket - JSON Communication
# ==========================================

@router.websocket("/ws")
async def chat_websocket(websocket: WebSocket):

    await websocket.accept()

    print("WebSocket connection established")

    try:

        while True:

            # Receive JSON message
            data = await websocket.receive_json()

            if not isinstance(data, dict):
                await websocket.send_json({
                    "type": "error",
                    "message": "Invalid message format"
                })
                continue

            question = data.get("question", "").strip()
            session_id = data.get("session_id", "").strip()

            print("Question:", question)
            print("Session ID:", session_id)

            # Validate question and session ID
            if not question or not session_id:

                await websocket.send_json({
                    "type": "error",
                    "message": "Question and session ID are required"
                })

                continue

            # Step 1: Create LangChain RAG chain
            try:

                rag_chain = await run_in_threadpool(
                    create_rag_chain,
                    session_id,
                    top_k=5
                )

            except Exception as error:

                await websocket.send_json({
                    "type": "error",
                    "message": f"RAG chain creation failed: {str(error)}"
                })

                continue

            # Step 2: Start generating the answer
            answer_generator = rag_chain.stream({
                "question": question
            })

            try:

                while True:

                    # Get next generated chunk in a worker thread
                    has_chunk, chunk = await run_in_threadpool(
                        get_next_chunk,
                        answer_generator
                    )

                    # Stop when generation is complete
                    if not has_chunk:
                        break

                    # Send generated chunk to frontend
                    await websocket.send_json({
                        "type": "token",
                        "content": chunk
                    })

                # Notify frontend that generation is complete
                await websocket.send_json({
                    "type": "done"
                })

            except Exception as error:

                await websocket.send_json({
                    "type": "error",
                    "message": f"Answer generation failed: {str(error)}"
                })

    except WebSocketDisconnect:

        print("WebSocket client disconnected")
