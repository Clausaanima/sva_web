from pydantic import BaseModel, Field


class CompanyStatsOut(BaseModel):
    """Публичный срез масштаба SVA из каталога (без авторизации)."""

    products_in_stock: int = Field(ge=0)
    products_in_transit: int = Field(ge=0)
    categories_count: int = Field(ge=0)
    countries_count: int = Field(ge=0)
    suppliers_count: int = Field(ge=0)
    sku_positions_in_stock: int = Field(ge=0)
