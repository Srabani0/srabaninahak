import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ResourceList } from "@/components/admin/resource-list";
import { loadList } from "@/lib/admin/loaders";
import { isResourceKey, RESOURCES } from "@/lib/admin/resources";
import { requireAdmin } from "@/lib/auth/server";

type Params = { params: Promise<{ resource: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { resource } = await params;
  return { title: isResourceKey(resource) ? RESOURCES[resource].label : "Not found" };
}

export default async function ResourceListPage({ params }: Params) {
  await requireAdmin();
  const { resource } = await params;
  if (!isResourceKey(resource)) notFound();
  const rows = await loadList(resource);
  return <ResourceList key={resource} resourceKey={resource} rows={rows} />;
}
