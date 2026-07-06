import { getTags } from "@/lib/services/tags.service";
import { TagManager } from "@/components/admin/tag-manager";
import { requireAdmin } from "@/lib/auth/require-admin";

export default async function AdminTagsPage() {
  await requireAdmin();
  const tags = await getTags();

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-semibold">Tags</h1>
      <TagManager initialTags={tags} />
    </div>
  );
}
