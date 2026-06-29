from fastapi import APIRouter



from app.schemas.fitting_room import (

    AiStatusResponse,

    AiProviderStatus,

    HarmonyAnalyzeRequest,

    HarmonyAnalyzeResponse,

    OllamaStatusResponse,

    VisualizeRequest,

    VisualizeResponse,

)

from app.services.fitting_room_ai_service import FittingRoomAiService



router = APIRouter(prefix="/fitting-room", tags=["Fitting room"])





@router.get("/ai/status", response_model=AiStatusResponse)

async def ai_status() -> AiStatusResponse:

    data = await FittingRoomAiService().ai_status()

    return AiStatusResponse(

        gigachat=AiProviderStatus(**data["gigachat"]),

        bouquet_sketch=AiProviderStatus(**data["bouquet_sketch"]),

        browser_cutout=AiProviderStatus(**data["browser_cutout"]),

    )





@router.get("/ai/ollama-status", response_model=OllamaStatusResponse)

async def ollama_status() -> OllamaStatusResponse:

    ok, model, hint = await FittingRoomAiService().ollama_status()

    return OllamaStatusResponse(available=ok, model=model, hint=hint)





@router.post("/ai/harmony", response_model=HarmonyAnalyzeResponse)

async def analyze_harmony(body: HarmonyAnalyzeRequest) -> HarmonyAnalyzeResponse:

    data = await FittingRoomAiService().analyze_harmony(body.items)

    return HarmonyAnalyzeResponse.model_validate(data)





@router.post("/ai/visualize", response_model=VisualizeResponse)

async def visualize_bouquet(body: VisualizeRequest) -> VisualizeResponse:

    data = await FittingRoomAiService().visualize_bouquet(

        body.items,

        prompt_override=body.prompt_override,

    )

    return VisualizeResponse.model_validate(data)

