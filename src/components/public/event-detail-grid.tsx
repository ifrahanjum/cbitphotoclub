import {
  CalendarDays,
  Building2,
  MapPin,
  Users2,
  UploadCloud,
  RefreshCw,
  ImageIcon,
  Eye,
  HardDrive,
} from "lucide-react";
import type { Event } from "@/types/database";
import { formatBytes } from "@/lib/utils";

interface DetailItem {
  label: string;
  value: string;
  icon: typeof CalendarDays;
}

function formatDate(value: string | null, options: Intl.DateTimeFormatOptions) {
  if (!value) return "—";
  return new Date(value).toLocaleString(undefined, options);
}

/**
 * Every field the event details page is required to surface, laid out as a
 * responsive card grid: 2 columns on mobile, 3 on tablet, 5 on desktop.
 * Fields the event doesn't have set (e.g. no organizing club backfilled yet)
 * render as an em dash rather than being hidden, so the grid stays a stable
 * shape across events.
 */
export function EventDetailGrid({ event }: { event: Event }) {
  const items: DetailItem[] = [
    { label: "Academic Year", value: event.academic_year ?? "—", icon: CalendarDays },
    { label: "Department", value: event.department ?? "—", icon: Building2 },
    { label: "Venue", value: event.venue ?? "—", icon: MapPin },
    { label: "Organizing Club", value: event.organizing_club ?? "—", icon: Users2 },
    {
      label: "Event Date",
      value: formatDate(event.event_date, { dateStyle: "medium" }),
      icon: CalendarDays,
    },
    {
      label: "Upload Date",
      value: formatDate(event.created_at, { dateStyle: "medium" }),
      icon: UploadCloud,
    },
    {
      label: "Last Sync",
      value: event.drive_last_synced_at
        ? formatDate(event.drive_last_synced_at, { dateStyle: "medium", timeStyle: "short" })
        : "Not synced yet",
      icon: RefreshCw,
    },
    { label: "Total Photos", value: event.photo_count.toLocaleString(), icon: ImageIcon },
    { label: "Total Views", value: event.view_count.toLocaleString(), icon: Eye },
    { label: "Storage Used", value: formatBytes(event.storage_bytes), icon: HardDrive },
  ];

  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {items.map(({ label, value, icon: Icon }) => (
        <div
          key={label}
          className="rounded-lg border border-border bg-card p-3 sm:p-4"
        >
          <dt className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </dt>
          <dd className="mt-1.5 truncate text-sm font-medium sm:text-base" title={value}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
