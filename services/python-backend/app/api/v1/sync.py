import binascii
from fastapi import APIRouter, Header, HTTPException, Response
from app.models.schemas import SavePutRequest, SaveRecord
from app.services.save_diff_sync import SaveConflict, SaveDiffSync

router = APIRouter(prefix="/sync", tags=["sync"])
_store = SaveDiffSync()

@router.put("/saves/{game_uid}", response_model=SaveRecord)
def put_save(game_uid: str, req: SavePutRequest, response: Response,
             if_match: str | None = Header(default=None, alias="If-Match")):
    try:
        rec = _store.put(game_uid, req.slot, req.data_base64, req.device_id, if_match)
    except SaveConflict as e:
        raise HTTPException(status_code=409, detail={
            "error": "save_conflict", "current_etag": e.current_etag,
            "message": "Save changed on another device; GET it and retry with If-Match."})
    except (binascii.Error, ValueError):
        raise HTTPException(status_code=422, detail="data_base64 is not valid base64")
    response.headers["ETag"] = rec.etag
    return rec

@router.get("/saves/{game_uid}", response_model=SaveRecord)
def get_save(game_uid: str, slot: int = 0, response: Response = None):
    rec = _store.get(game_uid, slot)
    if rec is None:
        raise HTTPException(status_code=404, detail="save not found")
    if response is not None:
        response.headers["ETag"] = rec.etag
    return rec
