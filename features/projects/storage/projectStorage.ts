import type { Entity, Layer } from "@features/drawing/geometry/entities";

export function saveProjectData(
  id: string,
  entities: Map<string, Entity>,
  layers: Layer[]
) {
  localStorage.setItem(
    `drawcad:${id}:e`,
    JSON.stringify(Object.fromEntries(entities))
  );
  localStorage.setItem(`drawcad:${id}:l`, JSON.stringify(layers));
}

export function loadProjectData(
  id: string
): { entities: Map<string, Entity>; layers: Layer[] } | null {
  const raw = localStorage.getItem(`drawcad:${id}:e`);
  if (!raw) return null;
  const entities = new Map<string, Entity>(
    Object.entries(JSON.parse(raw) as Record<string, Entity>)
  );
  const layersRaw = localStorage.getItem(`drawcad:${id}:l`);
  const layers = layersRaw ? (JSON.parse(layersRaw) as Layer[]) : [];
  return { entities, layers };
}

export function deleteProjectData(id: string) {
  localStorage.removeItem(`drawcad:${id}:e`);
  localStorage.removeItem(`drawcad:${id}:l`);
}
