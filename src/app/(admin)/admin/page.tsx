import { getClubAnalytics, getMonthlyUploads } from "@/lib/services/analytics.service";
import { formatBytes } from "@/lib/utils";

export default async function AdminOverviewPage() {
  const [club, uploads] = await Promise.all([
    getClubAnalytics(),
    getMonthlyUploads().catch(() => []),
  ]);

  const cards = [
    { label: "Total Storage Used", value: formatBytes(club?.storage_used_bytes ?? 0) },
    { label: "Monthly Uploads", value: uploads.at(-1)?.count ?? 0 },
    { label: "Total Gallery Views", value: club?.total_views?.toLocaleString() ?? "—" },
  ];

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold">Dashboard Overview</h1>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="rounded-lg border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">{card.label}</p>
            <p className="mt-2 text-3xl font-semibold">{card.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
