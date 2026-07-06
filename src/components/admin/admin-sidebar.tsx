"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";

export function AdminSidebar({ memberName, isAdmin }: { memberName: string; isAdmin: boolean }) {
  const pathname = usePathname();

  const filteredNav = siteConfig.adminNav.filter((item) => {
    if (!isAdmin) {
      return ["Overview", "Events", "Gallery", "Analytics"].includes(item.label);
    }
    return true;
  });

  return (
    <aside className="w-64 shrink-0 border-r border-border p-6">
      <p className="mb-8 text-xs uppercase tracking-wider text-muted-foreground">
        Signed in as <span className="text-foreground">{memberName}</span>
      </p>
      <nav className="flex flex-col gap-1" aria-label="Admin">
        {filteredNav.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
