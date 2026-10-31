import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.config import UPLOADS_DIR, OUTPUTS_DIR, THUMBNAILS_DIR
from backend.database import init_db
from backend.routers import health, analysis, history

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("motion_analyzer")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown hooks."""
    logger.info("Initializing Human Motion Analyzer backend...")
    init_db()
    logger.info("Database and storage directories ready.")
    yield
    logger.info("Shutting down Human Motion Analyzer backend...")


app = FastAPI(
    title="Human Motion Analyzer API",
    description="Biomechanical pose estimation and motion analysis engine using OpenCV and MediaPipe.",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration restricted to local development origins
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static file directories for video previews, outputs, and thumbnails
app.mount("/api/static/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")
app.mount("/api/static/outputs", StaticFiles(directory=str(OUTPUTS_DIR)), name="outputs")
app.mount("/api/static/thumbnails", StaticFiles(directory=str(THUMBNAILS_DIR)), name="thumbnails")

# Register routers
app.include_router(health.router)
app.include_router(analysis.router)
app.include_router(history.router)


@app.get("/")
def root():
    return {
        "project": "Human Motion Analyzer",
        "description": "Visual computing research portfolio: 2D human pose estimation and joint angle kinematics",
        "version": "1.0.0",
        "docs_url": "/docs",
        "health_check": "/api/health"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)

