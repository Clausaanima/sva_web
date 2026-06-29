import Link from "next/link";

export default function AdminHelpPage() {
  return (
    <article className="prose prose-sm max-w-none space-y-6 text-sm">
      <h1 className="text-2xl font-semibold">Инструкции админ-панели</h1>

      <section className="space-y-2">
        <h2 className="text-lg font-medium">B2B-доступ</h2>
        <p className="text-muted-foreground">
          Пользователи, контрагенты, коды первого входа и сброс пароля.
        </p>
        <ol className="list-decimal space-y-2 pl-5">
          <li>Проверьте контрагента в 1С (заявка с сайта).</li>
          <li>Создайте пользователя: логин, ФИО, привязка контрагента, «Одобрен».</li>
          <li>Выпустите код → скопируйте сообщение → отправьте в WhatsApp или email.</li>
          <li>Клиент: site/login → «Первый вход» → код → пароль.</li>
          <li>Сброс пароля: кнопка в карточке пользователя → новый код → шаблон «Сброс пароля».</li>
        </ol>
        <p className="text-muted-foreground">
          Полный регламент:{" "}
          <code className="rounded bg-muted px-1 text-xs">
            documentation/04_operations/18_admin_panel_manager_guide_v1.md
          </code>
        </p>
      </section>

      <section className="space-y-2 border-t border-border pt-6">
        <h2 className="text-lg font-medium">Контент сайта</h2>
        <p className="text-muted-foreground">
          Фото товаров, витринные флаги, FAQ, баннеры главной и категории каталога.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <Link href="/admin/content/help" className="underline">
              Инструкция в админке
            </Link>
          </li>
          <li>
            <Link href="/admin/content" className="underline">
              Обзор контента
            </Link>
          </li>
        </ul>
        <p className="text-muted-foreground">
          Полный регламент:{" "}
          <code className="rounded bg-muted px-1 text-xs">
            documentation/04_operations/19_content_admin_manager_guide_v1.md
          </code>
        </p>
      </section>
    </article>
  );
}
