from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1 import ai, bios, library, sync

app = FastAPI(title="W3Labs-EmulAI Python Backend", version="2.0.0",
              description="Hash-only BIOS validation (BYOB), library matching, save sync, local AI adapters. "
                          "No BIOS/ROM/firmware binaries are shipped, hosted or accepted for upload.")
# Local development CORS only.
app.add_middleware(CORSMiddleware,
    allow_origins=["http://localhost:8081", "http://127.0.0.1:8081",
                   "http://localhost:19006", "http://127.0.0.1:19006"],
    allow_methods=["GET", "POST", "PUT"], allow_headers=["*"],
    expose_headers=["ETag"])

app.include_router(bios.router, prefix="/api/v1")
app.include_router(library.router, prefix="/api/v1")
app.include_router(sync.router, prefix="/api/v1")
app.include_router(ai.router, prefix="/api/v1")

@app.get("/health")
def health():
    return {"status": "ok", "version": "2.0.0"}
