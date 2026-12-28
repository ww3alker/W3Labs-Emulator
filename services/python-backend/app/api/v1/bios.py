from fastapi import APIRouter
from app.models.schemas import BiosManifest, BiosValidateRequest, BiosValidationResult
from app.services.hash_matcher import HashMatcher, load_manifest

router = APIRouter(prefix="/bios", tags=["bios"])

@router.get("/manifest", response_model=BiosManifest)
def get_manifest():
    return load_manifest()

@router.post("/validate", response_model=BiosValidationResult)
def validate(req: BiosValidateRequest):
    """Hash-only validation; BIOS binaries are never uploaded (BYOB)."""
    return HashMatcher().validate_bios(req)
