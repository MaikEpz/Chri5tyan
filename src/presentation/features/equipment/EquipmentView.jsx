import { useCallback, useEffect, useMemo, useState } from "react";
import { CatalogGrid } from "../../components/catalog/CatalogGrid.jsx";
import { SearchPanel } from "../../components/catalog/SearchPanel.jsx";
import { CatalogLoadState, useCatalogPage } from "../../components/catalog/useCatalogPage.jsx";
import { ViewIntro } from "../../components/layout/ViewIntro.jsx";
import { useHeroRecords } from "../../components/hero/HeroContext.js";
import { EquipmentDetailDialog } from "../../components/catalog/EquipmentDetailDialog.jsx";

export function EquipmentView({ catalogService, runProtected = (action) => action() }) {
  const [category, setCategory] = useState("Todos");
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [query, setQuery] = useState("");
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    void catalogService.getManagedCatalogs(controller.signal)
      .then((catalogs) => setCategoryOptions(catalogs.equipmentCategories || []))
      .catch(() => setCategoryOptions([]));
    return () => controller.abort();
  }, [catalogService]);
  const categoryId = useMemo(
    () => categoryOptions.find((option) => option.name === category)?.id,
    [category, categoryOptions],
  );
  const filters = useMemo(() => ["Todos", ...categoryOptions.map((option) => option.name)], [categoryOptions]);
  const request = useCallback(
    (page, signal) => catalogService.listEquipment({
      q: query.trim(),
      categoryId,
      page,
      size: 12,
      sort: "createdAt,desc",
    }, signal),
    [catalogService, categoryId, query],
  );
  const catalog = useCatalogPage(request);
  useHeroRecords(catalog.records, setSelectedEquipment);

  return (
    <div className="workspace-view">
      <ViewIntro
        compact
        eyebrow="Equipos"
        title="Todo lo necesario, en un solo lugar"
        copy="Busca equipos por nombre o explora cada categoría."
      />
      <SearchPanel
        placeholder="Buscar equipo por nombre"
        filters={filters}
        activeFilterCount={category === "Todos" ? 0 : 1}
        activeFilter={category}
        onFilterChange={setCategory}
        query={query}
        onQueryChange={setQuery}
      >
        <CatalogGrid
          records={catalog.records}
          emptyMessage="No encontramos equipos con esos filtros."
          error={catalog.error}
          loading={catalog.loading}
          loadingMore={catalog.loadingMore}
          onViewDetails={setSelectedEquipment}
        />
        <CatalogLoadState {...catalog} onLoadMore={catalog.loadMore} />
      </SearchPanel>
      {selectedEquipment && <EquipmentDetailDialog record={selectedEquipment} onClose={() => setSelectedEquipment(null)} onOrder={(request) => runProtected(() => catalogService.createEquipmentOrder(selectedEquipment.id, request))} />}
    </div>
  );
}
