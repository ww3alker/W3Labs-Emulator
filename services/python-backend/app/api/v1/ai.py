from fastapi import APIRouter
from app.models.schemas import DiagnoseRequest, DiagnoseResponse, OcrTranslateRequest, OcrTranslateResponse
from app.services.compat_advisor import CompatAdvisor
from app.services.ocr_translator import OcrTranslator

router = APIRouter(prefix="/ai", tags=["ai"])

@router.post("/ocr-translate", response_model=OcrTranslateResponse)
def ocr_translate(req: OcrTranslateRequest):
    return OcrTranslator().translate(req)

@router.post("/diagnose", response_model=DiagnoseResponse)
def diagnose(req: DiagnoseRequest):
    return CompatAdvisor().diagnose(req)
