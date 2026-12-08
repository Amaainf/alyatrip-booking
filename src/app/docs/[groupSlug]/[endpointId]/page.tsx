import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BASE_URL, endpoints, getEndpoint } from "@/lib/catalog";
import EndpointDetail from "@/components/EndpointDetail";

export function generateStaticParams() {
  return endpoints.map((e) => ({
    groupSlug: e.groupSlug,
    endpointId: e.id.split("/").slice(1).join("/"),
  }));
}

export async function generateMetadata({
  params,
}: PageProps<"/docs/[groupSlug]/[endpointId]">): Promise<Metadata> {
  const { groupSlug, endpointId } = await params;
  const endpoint = getEndpoint(`${groupSlug}/${endpointId}`);
  if (!endpoint) return { title: "Endpoint not found" };
  return {
    title: endpoint.name,
    description:
      endpoint.description ||
      `${endpoint.method} ${endpoint.path} — Nuitee Connect API reference.`,
  };
}

export default async function EndpointPage({
  params,
}: PageProps<"/docs/[groupSlug]/[endpointId]">) {
  const { groupSlug, endpointId } = await params;
  const endpoint = getEndpoint(`${groupSlug}/${endpointId}`);
  if (!endpoint) notFound();

  const idx = endpoints.findIndex((e) => e.id === endpoint.id);
  const prev = idx > 0 ? endpoints[idx - 1] : undefined;
  const next = idx < endpoints.length - 1 ? endpoints[idx + 1] : undefined;

  return (
    <EndpointDetail
      endpoint={endpoint}
      baseUrl={BASE_URL}
      prev={prev}
      next={next}
    />
  );
}
