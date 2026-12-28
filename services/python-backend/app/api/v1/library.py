from fastapi import APIRouter
from app.models.schemas import LibraryMatchRequest, LibraryMatchResponse
from app.services.hash_matcher import HashMatcher

router = APIRouter(prefix="/library", tags=["library"])

@router.post("/match", response_model=LibraryMatchResponse)
def match(req: LibraryMatchRequest):
    return LibraryMatchResponse(matches=HashMatcher.match_library(req.items, req.references))
