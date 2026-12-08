import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ResourceForm } from "@/components/admin/resource-form";
import { loadEditor } from "@/lib/admin/loaders";
import { isResourceKey, RESOURCES } from "@/lib/admin/resources";
import { requireAdmin } from "@/lib/auth/server";

type Params = { params: Promise<{ resource: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { resource } = await params;
  return { title: isResourceKey(resource) ? `New ${RESOURCES[resource].singular.toLowerCase()}` : "Not found" };
}

export default async function NewResourcePage({ params }: Params) {
  await requireAdmin();
  const { resource } = await params;
  if (!isResourceKey(resource)) notFound();
  const data = await loadEditor(resource, null);
  if (!data) notFound();
  return <ResourceForm resourceKey={resource} {...data} />;
}
