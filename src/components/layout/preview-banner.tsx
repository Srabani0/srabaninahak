import { draftMode } from "next/headers";

/** Shown on detail pages while the admin is previewing drafts. */
export async function PreviewBanner({ path, isDraft }: { path: string; isDraft?: boolean }) {
  if (!(await draftMode()).isEnabled) return null;
  return (
    <div role="status" className="sticky top-0 z-[60] flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b-2 border-fg bg-[#fff4d6] px-4 py-2 text-center text-sm text-[#3d2c00]">
      <span>
        <strong>Preview mode</strong>
        {isDraft ? " — this item is a draft and isn't public yet." : " — showing drafts as well as published items."}
      </span>
      {/* Plain anchor: the route handler must run, not a client navigation. */}
      <a href={`/api/preview/exit?path=${encodeURIComponent(path)}`} className="font-semibold underline underline-offset-4">
        Exit preview
      </a>
    </div>
  );
}
