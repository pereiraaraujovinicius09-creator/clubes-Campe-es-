import type { CareerV2 } from "@/lib/game/career";
import type { MechanicRoute } from "@/lib/game/mechanic-directory";
import { CareerDashboardDepartments } from "./career-dashboard-departments";

export function MechanicHub({
  career,
  onOpen,
}: {
  career: CareerV2;
  onOpen: (r: MechanicRoute) => void;
}) {
  return <CareerDashboardDepartments full career={career} onOpen={onOpen} />;
}
