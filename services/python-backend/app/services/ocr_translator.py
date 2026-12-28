from __future__ import annotations
from app.models.schemas import OcrTranslateRequest, OcrTranslateResponse

class OcrTranslator:
    """Honest local adapter: no cloud OCR/translation is bundled.
    If the caller supplies text_hint (e.g. from on-device OCR), it is echoed
    back labelled as untranslated unless a real engine is wired in.
    It never fabricates a translation."""
    engine = "local-adapter (no OCR/translation engine configured)"

    def translate(self, req: OcrTranslateRequest) -> OcrTranslateResponse:
        source = (req.text_hint or "").strip()
        if not source:
            return OcrTranslateResponse(engine=self.engine, is_local_adapter=True,
                source_text="", translated_text="",
                note="No on-device OCR text supplied and no OCR engine configured on this server. "
                     "Run OCR on-device or configure a provider; nothing was fabricated.")
        return OcrTranslateResponse(engine=self.engine, is_local_adapter=True,
            source_text=source, translated_text=source,
            note=f"Echoed on-device OCR text untranslated ({req.source_lang} -> {req.target_lang}); "
                 "configure a real translation provider to translate.")
