import raw from "@/data/catalog.json";
import type { Catalog, Endpoint, ApiGroup } from "./types";

export const catalog = raw as Catalog;
export const BASE_URL = catalog.baseUrl;

export const groups: ApiGroup[] = catalog.groups;
export const endpoints: Endpoint[] = catalog.endpoints;

const byId = new Map(endpoints.map((e) => [e.id, e]));

export function getEndpoint(id: string): Endpoint | undefined {
  return byId.get(id);
}

export function endpointsByGroup(slug: string): Endpoint[] {
  return endpoints.filter((e) => e.groupSlug === slug);
}

export function groupBySlug(slug: string): ApiGroup | undefined {
  return groups.find((g) => g.slug === slug);
}

export function searchEndpoints(query: string): Endpoint[] {
  const q = query.trim().toLowerCase();
  if (!q) return endpoints;

  const terms = q.split(/\s+/);
  return endpoints.filter((e) => {
    const haystack = [
      e.name,
      e.path,
      e.method,
      e.group,
      e.description,
      ...e.tags,
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((t) => haystack.includes(t));
  });
}

export const TOTAL_ENDPOINTS = endpoints.length;
