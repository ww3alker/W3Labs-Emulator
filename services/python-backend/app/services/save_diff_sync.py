from __future__ import annotations
import base64, hashlib, threading
from app.models.schemas import SaveRecord

class SaveConflict(Exception):
    def __init__(self, current_etag: str):
        self.current_etag = current_etag

class SaveDiffSync:
    """In-memory save store with ETag/If-Match optimistic concurrency.
    Production deployments should back this with durable storage; the
    conflict semantics (409 on stale If-Match) are the contract."""
    def __init__(self):
        self._store: dict[tuple[str, int], SaveRecord] = {}
        self._lock = threading.Lock()

    @staticmethod
    def etag_for(data: bytes) -> str:
        return '"' + hashlib.sha256(data).hexdigest() + '"'

    def get(self, game_uid: str, slot: int) -> SaveRecord | None:
        return self._store.get((game_uid, slot))

    def put(self, game_uid: str, slot: int, data_base64: str, device_id: str,
            if_match: str | None) -> SaveRecord:
        data = base64.b64decode(data_base64, validate=True)
        with self._lock:
            current = self._store.get((game_uid, slot))
            if current is not None and if_match is not None and if_match != current.etag:
                raise SaveConflict(current.etag)
            if current is not None and if_match is None:
                # Refuse blind overwrite of an existing save.
                raise SaveConflict(current.etag)
            rec = SaveRecord(game_uid=game_uid, slot=slot, etag=self.etag_for(data),
                size_bytes=len(data), sha256=hashlib.sha256(data).hexdigest(),
                device_id=device_id, data_base64=data_base64)
            self._store[(game_uid, slot)] = rec
            return rec

    @staticmethod
    def diff_summary(old: bytes, new: bytes) -> dict:
        changed = sum(1 for a, b in zip(old, new) if a != b) + abs(len(old) - len(new))
        return {"old_size": len(old), "new_size": len(new), "changed_bytes_estimate": changed}
