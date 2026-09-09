import { AdminCatalogsView } from "./AdminCatalogsView.jsx";

export function AdminCastingCatalogsView({ catalogService }) {
  return (
    <AdminCatalogsView
      catalogService={catalogService}
      initialType="GENDER"
      title="Catálogos de casting"
      visibleGroupIds={["casting"]}
    />
  );
}
