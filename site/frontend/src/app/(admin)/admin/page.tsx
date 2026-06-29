import { AdminOverviewView } from "@/components/features/admin/admin-overview-view";

export default function AdminHomePage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Админ-панель B2B-доступа</h1>
      <p className="text-sm text-muted-foreground max-w-2xl">
        Контрагенты из 1С: один человек — один логин и несколько юрлиц; каждое юрлицо
        закрепляется только за одним логином (основное — для заказов по умолчанию).
      </p>
      <AdminOverviewView />
    </div>
  );
}
