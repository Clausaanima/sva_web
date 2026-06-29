from pydantic import BaseModel, Field





class HarmonyItemIn(BaseModel):

    product_name: str

    color_name: str | None = None

    variant_label: str | None = None





class HarmonyAnalyzeRequest(BaseModel):

    items: list[HarmonyItemIn] = Field(default_factory=list)





class HarmonyAnalyzeResponse(BaseModel):

    source: str

    notes: list[str]

    model: str | None = None





class AiProviderStatus(BaseModel):

    available: bool

    model: str | None = None

    hint: str





class AiStatusResponse(BaseModel):

    gigachat: AiProviderStatus

    bouquet_sketch: AiProviderStatus

    browser_cutout: AiProviderStatus





class OllamaStatusResponse(BaseModel):

    """Совместимость со старым фронтом: available = GigaChat."""



    available: bool

    model: str | None = None

    hint: str





class VisualizeItemIn(BaseModel):
    product_name: str
    color_name: str | None = None
    variant_label: str | None = None
    image_url: str | None = None


class VisualizeRequest(BaseModel):
    items: list[VisualizeItemIn] = Field(default_factory=list)
    prompt_override: str | None = None





class VisualizeResponse(BaseModel):

    source: str

    image_data_url: str | None = None

    hint: str

