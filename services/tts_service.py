import pyttsx3
import tempfile
import os

def generate_speech(text: str) -> str:

    # Create a temporary WAV file
    file_descriptor, audio_path = tempfile.mkstemp(
        suffix=".wav"
    )

    os.close(file_descriptor)

    try:
        # Initialize Windows SAPI5 engine
        engine = pyttsx3.init("sapi5")

        # Configure voice
        engine.setProperty("rate", 170)
        engine.setProperty("volume", 1.0)

        # Generate audio
        engine.save_to_file(text, audio_path)
        engine.runAndWait()

        engine.stop()

        return audio_path

    except Exception:
        if os.path.exists(audio_path):
            os.remove(audio_path)

        raise
