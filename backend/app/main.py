from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from contextlib import asynccontextmanager
import os

from app.database import engine, Base, get_db
from app.routers import auth, companies, esg_data, scoring, investors, admin, carbon
from app.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    Base.metadata.create_all(bind=engine)
    yield
    # Shutdown


app = FastAPI(
    title="ESG ScoreHub API",
    description="ESG Scoring and Carbon Tracking Platform API",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(companies.router, prefix="/api/companies", tags=["Companies"])
app.include_router(esg_data.router, prefix="/api/esg-data", tags=["ESG Data"])
app.include_router(scoring.router, prefix="/api/scoring", tags=["Scoring"])
app.include_router(investors.router, prefix="/api/investors", tags=["Investors"])
app.include_router(admin.router, prefix="/api/admin", tags=["Admin"])
app.include_router(carbon.router, prefix="/api/carbon", tags=["Carbon Tracking"])


@app.get("/")
async def root():
    return {
        "message": "Welcome to ESG ScoreHub API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy"}
