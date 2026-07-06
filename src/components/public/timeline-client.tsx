"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useMotionValue } from "framer-motion";
import { Calendar, ChevronRight } from "lucide-react";
import type { Event } from "@/types/database";
import { cn } from "@/lib/utils";

interface MonthGroup {
  key: string;
  label: string;
  events: Event[];
}

interface YearGroup {
  year: string;
  months: MonthGroup[];
}

/** Groups events by academic year, then by calendar month within that year.
 *  Events already arrive sorted by event_date descending (see
 *  getPublishedEvents), so group order + in-group order both fall out for
 *  free — no extra sort needed here. */
function groupEvents(events: Event[]): YearGroup[] {
  const yearMap = new Map<string, Map<string, MonthGroup>>();

  for (const event of events) {
    const year = event.academic_year ?? "Undated";
    const date = event.event_date ? new Date(event.event_date) : null;
    const monthKey = date
      ? `${year}__${date.getFullYear()}-${String(date.getMonth()).padStart(2, "0")}`
      : `${year}__undated`;
    const monthLabel = date
      ? date.toLocaleDateString("en-US", { month: "long", year: "numeric" })
      : "Undated";

    if (!yearMap.has(year)) yearMap.set(year, new Map());
    const months = yearMap.get(year)!;
    if (!months.has(monthKey)) months.set(monthKey, { key: monthKey, label: monthLabel, events: [] });
    months.get(monthKey)!.events.push(event);
  }

  return Array.from(yearMap.entries()).map(([year, months]) => ({
    year,
    months: Array.from(months.values()),
  }));
}

export function TimelineClient({ events }: { events: Event[] }) {
  const yearGroups = useMemo(() => groupEvents(events), [events]);

  return (
    <div className="mt-12 space-y-24 sm:space-y-32 font-amiamie">
      {yearGroups.map((group, i) => (
        <YearSection key={group.year} group={group} index={i} />
      ))}
    </div>
  );
}

function YearSection({ group, index }: { group: YearGroup; index: number }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const monthRefs = useRef(new Map<string, HTMLDivElement>());
  const [activeMonth, setActiveMonth] = useState(group.months[0]?.key);
  const progress = useMotionValue(0);

  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) {
          const key = visible.target.getAttribute("data-month-key");
          if (key) setActiveMonth(key);
        }
      },
      { root, rootMargin: "0px -70% 0px 0px", threshold: 0 }
    );

    monthRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [group.months]);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    progress.set(max > 0 ? el.scrollLeft / max : 0);
  }, [progress]);

  const scrollToMonth = (key: string) => {
    monthRefs.current.get(key)?.scrollIntoView({
      behavior: "smooth",
      inline: "start",
      block: "nearest",
    });
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{ duration: 0.8, ease: "circOut" }}
      className="relative border-b border-black/10 dark:border-white/10 pb-12"
    >
      {/* Month quick navigation */}
      <div className="scrollbar-none sticky top-20 z-20 -mx-6 mb-6 flex touch-pan-x gap-2.5 overflow-x-auto bg-white/90 dark:bg-black/90 px-6 py-3 backdrop-blur-md sm:mx-0 sm:px-0">
        {group.months.map((month) => (
          <button
            key={month.key}
            type="button"
            onClick={() => scrollToMonth(month.key)}
            aria-current={activeMonth === month.key ? "true" : undefined}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-xs uppercase tracking-widest transition-all duration-300 font-medium",
              activeMonth === month.key
                ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black font-semibold"
                : "border-black/20 text-black/60 dark:border-white/20 dark:text-white/60 hover:border-black/55 hover:text-black dark:hover:border-white/55 dark:hover:text-white"
            )}
          >
            {month.label}
          </button>
        ))}
      </div>

      {/* Horizontal, snap-scrolling strip for this academic year */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="scrollbar-none flex touch-pan-x snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth pb-8 [-webkit-overflow-scrolling:touch]"
      >
        {/* Sticky academic-year header */}
        <div className="sticky left-0 z-10 flex w-24 shrink-0 items-start bg-gradient-to-r from-white via-white/95 to-transparent dark:from-black dark:via-black/95 dark:to-transparent py-1 pr-6 sm:w-36">
          <motion.p
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, ease: "easeOut", delay: index * 0.05 }}
            className={cn(
              "font-amiamie-round font-black leading-none text-black dark:text-white uppercase",
              group.year === "Undated"
                ? "text-xl sm:text-2xl tracking-normal opacity-40"
                : "text-5xl sm:text-7xl tracking-tighter"
            )}
          >
            {group.year}
          </motion.p>
        </div>

        {group.months.map((month) => (
          <div
            key={month.key}
            ref={(el) => {
              if (el) monthRefs.current.set(month.key, el);
              else monthRefs.current.delete(month.key);
            }}
            data-month-key={month.key}
            className="flex w-[82vw] shrink-0 snap-start flex-col gap-6 pl-2 pr-6 first:pl-0 sm:w-80 sm:pl-4"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-sageGreen">{month.label}</p>
            <div className="flex flex-col gap-4">
              {month.events.map((event) => (
                <TimelineCard key={event.id} event={event} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Scroll-progress indicator */}
      <div className="mt-2 h-0.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
        <motion.div
          style={{ scaleX: progress, transformOrigin: "left" }}
          className="h-full w-full bg-sageGreen"
        />
      </div>
    </motion.section>
  );
}

function TimelineCard({ event }: { event: Event }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      whileHover={{ y: -4 }}
    >
      <Link
        href={`/gallery/${event.id}`}
        className="group flex gap-4 rounded-2xl border border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5 p-3.5 transition-all duration-300 hover:border-sageGreen hover:shadow-lg backdrop-blur-md"
      >
        <div className="relative aspect-square w-20 shrink-0 overflow-hidden rounded-xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5">
          {event.cover_photo_url ? (
            <Image
              src={event.cover_photo_url}
              alt={event.title}
              fill
              loading="lazy"
              sizes="80px"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          ) : null}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center font-amiamie">
          <p className="truncate font-amiamie-round font-black text-base tracking-wide text-black dark:text-white uppercase transition-colors group-hover:text-sageGreen">
            {event.title}
          </p>
          {event.event_date && (
            <span className="mt-1 inline-flex items-center gap-1.5 text-xs text-black/50 dark:text-white/50 tracking-wider">
              <Calendar className="h-3 w-3 text-sageGreen" />
              {new Date(event.event_date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </span>
          )}
        </div>

        <ChevronRight className="h-4 w-4 shrink-0 self-center text-sageGreen opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      </Link>
    </motion.div>
  );
}

