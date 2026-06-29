import { MaintenanceState } from "@/components/feedback/maintenance-state";
import {
  getMaintenanceEta,
  getMaintenanceMessage,
  isMaintenanceMode,
} from "@/lib/feedback/maintenance";

export const metadata = {
  title: "Технические работы — SVA Flora",
  robots: { index: false, follow: false },
};

export default function MaintenancePage() {
  return (
    <MaintenanceState
      active={isMaintenanceMode()}
      message={getMaintenanceMessage()}
      eta={getMaintenanceEta()}
    />
  );
}
