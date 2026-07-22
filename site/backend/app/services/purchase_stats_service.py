from __future__ import annotations

from uuid import UUID

from sqlalchemy.orm import Session

from app.core.database import set_rls_user
from app.repositories.purchase_stats import PurchaseStatsRepository
from app.schemas.stats import PurchaseStatsOut, TopPurchaseLineOut
from app.services.orders_service import _variant_label


class PurchaseStatsService:
    def __init__(self, db: Session, *, user_id: UUID) -> None:
        set_rls_user(db, user_id)
        self._repo = PurchaseStatsRepository(db, user_id=user_id)

    def get_stats(self) -> PurchaseStatsOut:
        summary = self._repo.get_summary()
        order_count = int(summary.get("order_count") or 0)
        total_amount = float(summary.get("total_amount_rub") or 0)
        total_packs = int(summary.get("total_packs") or 0)
        avg = total_amount / order_count if order_count else 0.0

        top_rows = self._repo.top_products(limit=6)
        top_products = [
            TopPurchaseLineOut(
                product_name=row["product_name"],
                variant_label=_variant_label(row),
                total_quantity=int(row["total_quantity"]),
                total_rub=float(row["total_rub"]),
                order_count=int(row["order_count"]),
            )
            for row in top_rows
        ]

        return PurchaseStatsOut(
            total_amount_rub=total_amount,
            order_count=order_count,
            total_packs=total_packs,
            average_order_rub=round(avg, 2),
            orders_last_90_days=int(summary.get("orders_last_90_days") or 0),
            last_order_at=summary.get("last_order_at"),
            top_products=top_products,
        )
