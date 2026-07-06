import { requireAdmin } from "@/lib/auth/require-admin";

export default async function AdminSettingsPage() {
  await requireAdmin();

  return (
    <div className="max-w-xl">
      <h1 className="mb-6 font-display text-2xl font-semibold">Settings</h1>
      
      <div className="rounded-lg border border-border p-6 space-y-4 bg-card">
        <h2 className="text-lg font-medium">Application Configuration</h2>
        <p className="text-sm text-muted-foreground">
          System settings are currently managed via environment variables in your <code>.env</code> file.
        </p>
        <div className="pt-4 border-t border-border space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">App URL</span>
            <span className="font-mono">{process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Google Drive Service Email</span>
            <span className="font-mono">{process.env.GOOGLE_DRIVE_CLIENT_EMAIL || "Not Configured"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
