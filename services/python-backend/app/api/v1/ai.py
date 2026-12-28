from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from app.models.schemas import (
    AiChatRequest, AiChatResponse, DiagnoseRequest, DiagnoseResponse,
    OcrTranslateRequest, OcrTranslateResponse,
)
from app.services import unorouter
from app.services.compat_advisor import CompatAdvisor
from app.services.ocr_translator import OcrTranslator

router = APIRouter(prefix="/ai", tags=["ai"])

@router.post("/ocr-translate", response_model=OcrTranslateResponse)
def ocr_translate(req: OcrTranslateRequest):
    return OcrTranslator().translate(req)

@router.post("/diagnose", response_model=DiagnoseResponse)
def diagnose(req: DiagnoseRequest):
    return CompatAdvisor().diagnose(req)

@router.post("/chat")
def chat(req: AiChatRequest):
    """EmulAI online via UnoRouter (modelo free-auto, streaming opcional).

    A chave é lida de UNOROUTER_API_KEY no ambiente do servidor; sem ela,
    responde 503 com instrução. Nenhuma chave trafega do cliente.
    """
    messages = [m.model_dump() for m in req.messages]
    try:
        if req.stream:
            return StreamingResponse(
                unorouter.chat_stream(messages, req.model),
                media_type="text/event-stream",
            )
        return AiChatResponse(**unorouter.chat(messages, req.model))
    except unorouter.UnoRouterError as e:
        raise HTTPException(status_code=e.status, detail=e.message) from None
