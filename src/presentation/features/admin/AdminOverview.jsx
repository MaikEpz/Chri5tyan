import { AdminIcon } from "../../components/admin/AdminIcon.jsx";
import { ADMIN_NAV_GROUPS } from "../../components/admin/adminNavigationModel.js";
import { ViewIntro } from "../../components/layout/ViewIntro.jsx";

export function AdminOverview({ onNavigate }) {
  return (
    <div className="workspace-view admin-overview">
      <ViewIntro
        eyebrow="Administración"
        title="Centro de control"
        copy="Revisa registros, organiza el contenido y ajusta las opciones que usa la plataforma."
      />
      <div className="admin-overview-groups">
        {ADMIN_NAV_GROUPS.map((group) => (
          <section className="admin-overview-group" key={group.id} aria-labelledby={`admin-overview-${group.id}`}>
            <header><span>{String(ADMIN_NAV_GROUPS.indexOf(group) + 1).padStart(2, "0")}</span><h2 id={`admin-overview-${group.id}`}>{group.label}</h2></header>
            <div>
              {group.items.map((item) => (
                <button key={item.id} type="button" onClick={() => onNavigate(item.id)}>
                  <span className="admin-navigation-icon"><AdminIcon name={item.icon} /></span>
                  <span><strong>{item.label}</strong><small>{item.description}</small></span>
                  <AdminIcon name="chevron" className="admin-overview-arrow" />
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
