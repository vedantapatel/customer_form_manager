"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormRecord, OrgSettings } from "@/lib/types";
import FormBuilderPanel from "@/components/admin/FormBuilderPanel";
import FilledDataPanel from "@/components/admin/FilledDataPanel";
import OrgSecurityPanel from "@/components/admin/OrgSecurityPanel";
import {
  LayoutGrid,
  Database,
  Settings,
  LogOut,
  ExternalLink,
  Sparkles,
} from "lucide-react";

type TabKey = "builder" | "filled_data" | "settings";

export default function AdminDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("builder");
  const [loading, setLoading] = useState(true);
  const [org, setOrg] = useState<OrgSettings>({
    id: 1,
    org_name: "Umiya Enterprise",
    org_description: "",
  });
  const [forms, setForms] = useState<FormRecord[]>([]);
  const [username, setUsername] = useState("umiya");

  const loadDashboard = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/dashboard");
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const data = await res.json();
      if (data.ok) {
        setOrg(data.org_settings);
        setForms(data.forms || []);
        setUsername(data.username || "umiya");
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const totalSubmissions = forms.reduce((acc, f) => acc + (f.submission_count || 0), 0);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7fb]">
        <div className="text-sm font-semibold text-slate-500">Loading Admin Portal...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      {/* Admin Header showing Organization Name & Description */}
      <header className="border-b border-slate-200 bg-white shadow-xs">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-200">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-lg font-bold text-slate-900 sm:text-xl">
                    {org.org_name}
                  </h1>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                    Admin: {username}
                  </span>
                </div>
                {org.org_description && (
                  <p className="truncate text-xs text-slate-600 sm:text-sm">
                    {org.org_description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/"
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Public Form
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          </div>

          {/* Primary Navigation Tabs */}
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("builder")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                activeTab === "builder"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              Form Builder
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("filled_data")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                activeTab === "filled_data"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
              }`}
            >
              <Database className="h-4 w-4" />
              <span>Filled Data</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  activeTab === "filled_data"
                    ? "bg-white/20 text-white"
                    : "bg-indigo-600 text-white"
                }`}
              >
                {totalSubmissions}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                activeTab === "settings"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <Settings className="h-4 w-4" />
              Organization &amp; Password
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === "builder" && (
          <FormBuilderPanel forms={forms} onRefreshDashboard={loadDashboard} />
        )}
        {activeTab === "filled_data" && (
          <FilledDataPanel forms={forms} onRefreshDashboard={loadDashboard} />
        )}
        {activeTab === "settings" && (
          <OrgSecurityPanel org={org} onUpdated={loadDashboard} />
        )}
      </main>
    </div>
  );
}
