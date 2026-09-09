import { AdminCatalogsView } from "./AdminCatalogsView.jsx";

export function AdminManagedCatalogsView({ catalogService }) {
  return (
    <AdminCatalogsView
      catalogService={catalogService}
      initialType="EQUIPMENT_CATEGORY"
      title="Catálogos generales"
      visibleGroupIds={["content"]}
    />
  );
}
