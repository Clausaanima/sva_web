"""Import 1C flower photos into product_images + frontend public/catalog."""
from __future__ import annotations

import argparse
import os
import re
import shutil
import sys
import uuid
from collections import defaultdict
from pathlib import Path

import psycopg

_BACKEND = Path(__file__).resolve().parents[1]
if str(_BACKEND) not in sys.path:
    sys.path.insert(0, str(_BACKEND))

from app.core.config import get_settings  # noqa: E402
from app.services.product_image_storage import save_product_image  # noqa: E402

IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp", ".jfif"}
DEFAULT_SOURCE = Path(
    os.environ.get("PHOTOS_1C_DIR", r"C:\Users\User\Downloads\выгрузка 1с"),
)
PUBLIC_CATALOG = Path(
    os.environ.get(
        "CATALOG_PUBLIC_DIR",
        Path(__file__).resolve().parents[2] / "frontend" / "public" / "catalog",
    )
)


def _db_url() -> str:
    return os.environ.get(
        "DATABASE_URL",
        "postgresql://postgres:SvaPostgres_2026!@127.0.0.1:5433/sva",
    ).replace("postgresql+psycopg://", "postgresql://")


def norm(s: str) -> str:
    s = s.lower().strip()
    s = re.sub(r"\s+", " ", s)
    s = re.sub(r"[^\w\sа-яё-]", "", s, flags=re.IGNORECASE)
    return s


def score_match(folder_cat: str, folder_prod: str, prod_name: str, cat_name: str) -> int:
    fn = norm(folder_prod)
    pn = norm(prod_name)
    fc = norm(folder_cat)
    cn = norm(cat_name or "")

    if not fn or not pn:
        return 0

    s = 0
    if fn == pn:
        s = 100
    elif pn == fn:
        s = 100
    elif pn in fn:
        s = 92
    elif fn in pn:
        s = 88
    else:
        # «Гортензия Barcelona» vs «Barcelona» в той же категории
        parts_fn = fn.split()
        parts_pn = pn.split()
        if parts_fn and parts_pn and parts_fn[-1] == parts_pn[-1] and len(parts_fn[-1]) > 3:
            s = max(s, 75)
        if (
            len(parts_fn) >= 2
            and len(parts_pn) >= 2
            and parts_fn[-2:] == parts_pn[-2:]
        ):
            s = max(s, 82)

    if cn and fc and (fc == cn or fc in cn or cn in fc):
        s += 8
    elif cn and fc:
        s -= 5

    return s


def load_products(cur) -> list[tuple[str, str, str]]:
    cur.execute(
        """
        SELECT p.id::text, p.name, COALESCE(c.name, '')
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        WHERE p.is_active
        """
    )
    return [(r[0], r[1], r[2]) for r in cur.fetchall()]


def iter_photo_folders(root: Path):
    for cat_dir in sorted(root.iterdir()):
        if not cat_dir.is_dir():
            continue
        for prod_dir in cat_dir.iterdir():
            if not prod_dir.is_dir():
                continue
            files = sorted(
                f
                for f in prod_dir.iterdir()
                if f.is_file() and f.suffix.lower() in IMAGE_EXT
            )
            if files:
                yield cat_dir.name, prod_dir.name, files


def pick_product_id(
    folder_cat: str,
    folder_prod: str,
    products: list[tuple[str, str, str]],
    min_score: int,
) -> str | None:
    best_id: str | None = None
    best_score = 0
    for pid, pname, cname in products:
        s = score_match(folder_cat, folder_prod, pname, cname)
        if s > best_score:
            best_score = s
            best_id = pid
    if best_score >= min_score:
        return best_id
    return None


def import_photos(
    source: Path,
    public_dir: Path,
    *,
    dry_run: bool = False,
    min_score: int = 85,
    max_per_product: int = 12,
) -> dict[str, int]:
    if not source.is_dir():
        raise FileNotFoundError(source)

    settings = get_settings()
    use_s3 = settings.s3_catalog_configured

    products = []
    stats = defaultdict(int)

    with psycopg.connect(_db_url()) as conn:
        with conn.cursor() as cur:
            products = load_products(cur)
            stats["products_in_db"] = len(products)

            if not dry_run:
                cur.execute("DELETE FROM product_images")
                if not use_s3 and public_dir.exists():
                    for child in public_dir.iterdir():
                        if child.is_dir():
                            shutil.rmtree(child, ignore_errors=True)
                if not use_s3:
                    public_dir.mkdir(parents=True, exist_ok=True)

            per_product_count: dict[str, int] = defaultdict(int)
            per_product_paths: dict[str, list[tuple[int, str, Path]]] = defaultdict(list)

            for folder_cat, folder_prod, files in iter_photo_folders(source):
                stats["folders"] += 1
                pid = pick_product_id(folder_cat, folder_prod, products, min_score)
                if not pid:
                    stats["unmatched"] += 1
                    continue
                stats["matched_folders"] += 1

                for src in files:
                    if per_product_count[pid] >= max_per_product:
                        stats["skipped_cap"] += 1
                        break
                    sort_i = per_product_count[pid]
                    ext = ".jpg" if src.suffix.lower() in {".jpg", ".jpeg", ".jfif"} else src.suffix.lower()
                    rel = f"/catalog/{pid}/{sort_i:03d}{ext}"
                    per_product_paths[pid].append((sort_i, rel, src))
                    per_product_count[pid] += 1
                    stats["files"] += 1

            for pid, items in per_product_paths.items():
                items.sort(key=lambda x: x[0])
                for i, (sort_i, rel, src) in enumerate(items):
                    is_main = i == 0
                    if not dry_run:
                        data = src.read_bytes()
                        file_ext = Path(rel).suffix or ".jpg"
                        stored_path = save_product_image(
                            product_id=pid,
                            sort_order=sort_i,
                            ext=file_ext,
                            data=data,
                            public_dir=public_dir,
                        )
                        cur.execute(
                            """
                            INSERT INTO product_images (
                                id, product_id, image_path, is_main, sort_order
                            ) VALUES (%s, %s, %s, %s, %s)
                            ON CONFLICT (image_path) DO UPDATE SET
                                product_id = EXCLUDED.product_id,
                                is_main = EXCLUDED.is_main,
                                sort_order = EXCLUDED.sort_order
                            """,
                            (str(uuid.uuid4()), pid, stored_path, is_main, sort_i),
                        )
                stats["products_with_images"] += 1

            if not dry_run:
                conn.commit()

    return dict(stats)


def main() -> None:
    parser = argparse.ArgumentParser(description="Import 1C photos into SVA catalog")
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--public-dir", type=Path, default=PUBLIC_CATALOG)
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--min-score", type=int, default=85)
    parser.add_argument("--max-per-product", type=int, default=20)
    args = parser.parse_args()

    stats = import_photos(
        args.source,
        args.public_dir,
        dry_run=args.dry_run,
        min_score=args.min_score,
        max_per_product=args.max_per_product,
    )
    print("Import stats:")
    for k, v in sorted(stats.items()):
        print(f"  {k}: {v}")


if __name__ == "__main__":
    main()
