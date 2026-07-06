"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MONTHS = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

interface FilterOptions {
  departments: string[];
  venues: string[];
  academicYears: string[];
  categories: string[];
  organizingClubs: string[];
}

interface InitialFilters {
  q?: string;
  department?: string;
  venue?: string;
  year?: string;
  category?: string;
  club?: string;
  month?: string;
}

/** Query params this bar owns — used to build "clear filters" and to detect if anything is active. */
const FILTER_KEYS = ["q", "department", "venue", "year", "category", "club", "month"] as const;

export function EventFilters({
  options,
  initial,
}: {
  options: FilterOptions;
  initial: InitialFilters;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(initial.q ?? "");
  const [isPending, startTransition] = useTransition();

  const hasActiveFilters = FILTER_KEYS.some((key) => Boolean(initial[key]));

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateParam("q", q);
  }

  function clearFilters() {
    setQ("");
    startTransition(() => router.push(pathname));
  }

  return (
    <div className="mt-8 space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search events…"
            className="pl-9"
            aria-label="Search events"
          />
        </form>

        <div className="flex flex-wrap gap-3">
          <Select
            value={initial.year ?? ""}
            onChange={(e) => updateParam("year", e.target.value)}
            aria-label="Filter by academic year"
          >
            <option value="">All years</option>
            {options.academicYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>

          <Select
            value={initial.month ?? ""}
            onChange={(e) => updateParam("month", e.target.value)}
            aria-label="Filter by month"
          >
            <option value="">All months</option>
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </Select>

          <Select
            value={initial.department ?? ""}
            onChange={(e) => updateParam("department", e.target.value)}
            aria-label="Filter by department"
          >
            <option value="">All departments</option>
            {options.departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>

          <Select
            value={initial.venue ?? ""}
            onChange={(e) => updateParam("venue", e.target.value)}
            aria-label="Filter by venue"
          >
            <option value="">All venues</option>
            {options.venues.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </Select>

          <Select
            value={initial.club ?? ""}
            onChange={(e) => updateParam("club", e.target.value)}
            aria-label="Filter by organizing club"
          >
            <option value="">All organizing clubs</option>
            {options.organizingClubs.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

          <Select
            value={initial.category ?? ""}
            onChange={(e) => updateParam("category", e.target.value)}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {options.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-muted-foreground"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </Button>
          )}
        </div>
      </div>

      <div
        aria-hidden={!isPending}
        className={cn(
          "h-0.5 w-full origin-left scale-x-0 rounded-full bg-primary/60 transition-transform duration-300",
          isPending && "scale-x-100 animate-pulse"
        )}
      />
    </div>
  );
}
