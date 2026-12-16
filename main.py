from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi import Request

from routers import upload, chat, tts


# Project directory
BASE_DIR = Path(__file__).resolve().parent

# Create FastAPI application
app = FastAPI(
    title="ChatWithPDF",
    description="Chat with PDF using Qwen and Nomic",
    version="1.0.0"
)

# Register upload router
app.include_router(upload.router)

# Register chat router
app.include_router(chat.router)

# Register tts router
app.include_router(tts.router)

# Frontend directories
STATIC_DIR = BASE_DIR / "static"
TEMPLATE_DIR = BASE_DIR / "templates"

# Create directories if they don't exist
STATIC_DIR.mkdir(parents=True, exist_ok=True)

(STATIC_DIR / "css").mkdir(
    parents=True,
    exist_ok=True
)

(STATIC_DIR / "js").mkdir(
    parents=True,
    exist_ok=True
)

TEMPLATE_DIR.mkdir(
    parents=True,
    exist_ok=True
)

# Mount static files
app.mount(
    "/static",
    StaticFiles(directory=STATIC_DIR),
    name="static"
)

# Configure templates
templates = Jinja2Templates(directory=TEMPLATE_DIR)

# Home route

@app.get("/")
async def home(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={}
    )


# Health check
@app.get("/health")
def health():

    return {
        "status": "running",
        "message": "ChatWithPDF backend is working"
    }
