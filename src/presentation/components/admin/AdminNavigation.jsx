import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AdminIcon } from "./AdminIcon.jsx";
import { ADMIN_NAV_GROUPS, ADMIN_OVERVIEW_ITEM, findAdminNavigationItem } from "./adminNavigationModel.js";

export function AdminNavigation({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const current = findAdminNavigationItem(value);

  const select = (id) => {
    onChange(id);
    setOpen(false);
  };

  return (
    <>
      <aside className="admin-sidebar" aria-label="Navegación administrativa">
        <div className="admin-sidebar-heading">
          <span>Área privada</span>
          <strong>Administración</strong>
        </div>
        <NavigationButton item={ADMIN_OVERVIEW_ITEM} active={value === "overview"} onClick={() => select("overview")} />
        {ADMIN_NAV_GROUPS.map((group) => (
          <section className="admin-navigation-group" key={group.id} aria-labelledby={`admin-nav-${group.id}`}>
            <h2 id={`admin-nav-${group.id}`}>{group.label}</h2>
            {group.items.map((item) => <NavigationButton key={item.id} item={item} active={value === item.id} onClick={() => select(item.id)} />)}
          </section>
        ))}
      </aside>

      <div className="admin-mobile-navigation">
        <button ref={triggerRef} className="admin-mobile-navigation-trigger" type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
          <span className="admin-navigation-icon"><AdminIcon name={current.icon} /></span>
          <span><small>Administración</small><strong>{current.label}</strong></span>
          <AdminIcon name="menu" className="admin-mobile-navigation-menu-icon" />
        </button>
      </div>
      {open && <AdminNavigationSheet value={value} onSelect={select} onClose={() => setOpen(false)} returnFocusRef={triggerRef} />}
    </>
  );
}

function NavigationButton({ item, active, onClick }) {
  return (
    <button className="admin-navigation-button" type="button" data-active={active ? "true" : undefined} aria-current={active ? "page" : undefined} onClick={onClick}>
      <span className="admin-navigation-icon"><AdminIcon name={item.icon} /></span>
      <span className="admin-navigation-copy"><strong>{item.label}</strong><small>{item.description}</small></span>
      {active && <span className="admin-navigation-active-mark" aria-hidden="true" />}
    </button>
  );
}

function AdminNavigationSheet({ value, onSelect, onClose, returnFocusRef }) {
  const panelRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = [...panelRef.current.querySelectorAll("button:not([disabled])")];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      returnFocusRef.current?.focus();
    };
  }, [onClose, returnFocusRef]);

  return createPortal(
    <div className="admin-navigation-sheet-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section ref={panelRef} className="admin-navigation-sheet" role="dialog" aria-modal="true" aria-labelledby="admin-navigation-sheet-title">
        <header><div><small>Área privada</small><h2 id="admin-navigation-sheet-title">Ir a una sección</h2></div><button ref={closeRef} type="button" aria-label="Cerrar menú" onClick={onClose}><AdminIcon name="close" /></button></header>
        <NavigationButton item={ADMIN_OVERVIEW_ITEM} active={value === "overview"} onClick={() => onSelect("overview")} />
        {ADMIN_NAV_GROUPS.map((group) => <section className="admin-navigation-group" key={group.id}><h3>{group.label}</h3>{group.items.map((item) => <NavigationButton key={item.id} item={item} active={value === item.id} onClick={() => onSelect(item.id)} />)}</section>)}
      </section>
    </div>,
    document.body,
  );
}
