import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ResourceForm } from "@/components/admin/resource-form";
import { loadEditor } from "@/lib/admin/loaders";
import { isResourceKey, RESOURCES } from "@/lib/admin/resources";
import { requireAdmin } from "@/lib/auth/server";

type Params = { params: Promise<{ resource: string; id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { resource } = await params;
  return { title: isResourceKey(resource) ? `Edit ${RESOURCES[resource].singular.toLowerCase()}` : "Not found" };
}

export default async function EditResourcePage({ params }: Params) {
  await requireAdmin();
  const { resource, id } = await params;
  if (!isResourceKey(resource) || !UUID.test(id)) notFound();
  const data = await loadEditor(resource, id);
  if (!data) notFound();
  // Keyed by id so navigating between items resets the form state.
  return <ResourceForm key={id} resourceKey={resource} {...data} />;
}
