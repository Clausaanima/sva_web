import Link from "next/link";

import { AdminHowTo } from "@/components/features/admin/admin-how-to";
import { AdminPageHeader } from "@/components/features/admin/admin-page-header";

export default function AdminContentHelpPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Инструкция по контенту"
        description="Краткая справка для сотрудников SVA. Полный документ — в репозитории."
      />

      <AdminHowTo title="С чего начать" defaultOpen>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            Откройте <Link href="/admin/content/products" className="underline">Товары</Link> и
            найдите позицию по названию как в 1С.
          </li>
          <li>
            Загрузите фото в карточке товара — главное фото показывается в каталоге.
          </li>
          <li>
            Цены и остатки приходят из 1С и здесь не редактируются.
          </li>
          <li>
            FAQ правьте в разделе{" "}
            <Link href="/admin/content/faq" className="underline">
              Вопросы и ответы
            </Link>
            .
          </li>
          <li>
            Порядок категорий в фильтре — в разделе{" "}
            <Link href="/admin/content/categories" className="underline">
              Категории
            </Link>
            .
          </li>
        </ol>
      </AdminHowTo>

      <p className="text-sm text-muted-foreground">
        Подробное руководство:{" "}
        <code className="rounded bg-muted px-1 text-xs">
          documentation/04_operations/19_content_admin_manager_guide_v1.md
        </code>
      </p>
    </div>
  );
}
