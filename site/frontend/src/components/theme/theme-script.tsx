import { DEFAULT_THEME, THEME_STORAGE_KEY } from "@/lib/theme/constants";

/** Синхронно до гидрации — без мигания темы. */
export function ThemeScript() {
  const script = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var d=${JSON.stringify(DEFAULT_THEME)};var t=localStorage.getItem(k);var theme=t==='light'||t==='dark'?t:d;var r=document.documentElement;r.classList.toggle('dark',theme==='dark');}catch(e){document.documentElement.classList.add('dark');}})();`;

  return (
    <script
      dangerouslySetInnerHTML={{ __html: script }}
      suppressHydrationWarning
    />
  );
}
