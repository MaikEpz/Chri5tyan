import { useEffect, useState } from "react";
import { PortfolioProjectDialog } from "./PortfolioProjectDialog.jsx";

export function PortfolioProjectsSection({ catalogService, castingProfileId, locationId }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(Boolean(catalogService?.listPortfolio));
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!catalogService?.listPortfolio || (!castingProfileId && !locationId)) {
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    void catalogService.listPortfolio({
      castingProfileId: castingProfileId || undefined,
      locationId: locationId || undefined,
      page: 0,
      size: 24,
      sort: "displayOrder,asc",
    }, controller.signal).then((page) => setProjects(page.records || []))
      .catch((error) => { if (error?.name !== "AbortError") setProjects([]); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [castingProfileId, catalogService, locationId]);

  if (loading) return <section className="grid gap-3"><h3 className="m-0 text-sm font-semibold text-white/75">Proyectos del portafolio</h3><p className="m-0 text-sm text-white/35">Cargando proyectos…</p></section>;
  if (!projects.length) return null;

  return <>
    <section className="grid gap-3">
      <h3 className="m-0 text-sm font-semibold text-white/75">Proyectos del portafolio</h3>
      <div className="grid gap-2 sm:grid-cols-2">{projects.map((project) => <button key={project.id} type="button" className="grid gap-1 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-left transition-colors hover:border-white/25 hover:bg-white/[0.075] focus-visible:outline-2 focus-visible:outline-white" onClick={() => setSelected(project)}><span className="text-[0.62rem] font-semibold tracking-wide text-white/35 uppercase">{project.category}</span><strong className="text-sm text-white/85">{project.title}</strong></button>)}</div>
    </section>
    {selected && <PortfolioProjectDialog project={selected} onClose={() => setSelected(null)} />}
  </>;
}
