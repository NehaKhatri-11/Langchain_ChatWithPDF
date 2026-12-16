import os

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask
from pydantic import BaseModel

from services.tts_service import generate_speech


router = APIRouter(
    prefix="/tts",
    tags=["Text to Speech"]
)


class TTSRequest(BaseModel):
    text: str


@router.post("/")
def text_to_speech(request: TTSRequest):

    text = request.text.strip()

    # Validate text
    if not text:
        raise HTTPException(
            status_code=400,
            detail="Text cannot be empty"
        )

    try:
        # Generate speech using pyttsx3
        audio_path = generate_speech(text)

        # Return audio and delete temporary file afterward
        return FileResponse(
            audio_path,
            media_type="audio/wav",
            filename="speech.wav",
            background=BackgroundTask(
                os.remove,
                audio_path
            )
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Speech generation failed: {str(error)}"
        )
