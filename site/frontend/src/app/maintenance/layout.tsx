/** Без AppShell — заглушка автономна, без запросов к API. */
export default function MaintenanceLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
