"""
ALMANAK AI Service
FastAPI microservice for book cover preprocessing using OpenCV and OCR text extraction.
"""
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List

app = FastAPI(
    title="ALMANAK AI Book Identification Service",
    description="Campus book cover analysis, image preprocessing, and metadata extraction.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class BookDetectionResult(BaseModel):
    title: Optional[str] = None
    author: Optional[str] = None
    isbn: Optional[str] = None
    confidence: float = 0.0
    extracted_text_blocks: List[str] = []

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "almanak-ai-engine"}

@app.post("/scan-cover", response_model=BookDetectionResult)
async def scan_book_cover(file: UploadFile = File(...)):
    # Placeholder for Phase 8 implementation
    return BookDetectionResult(
        title=None,
        author=None,
        isbn=None,
        confidence=0.0,
        extracted_text_blocks=[]
    )
