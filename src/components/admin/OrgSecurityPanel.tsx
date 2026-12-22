"use client";

import React, { useState } from "react";
import { OrgSettings } from "@/lib/types";
import { Building2, KeyRound, Save, CheckCircle2, AlertCircle } from "lucide-react";

interface OrgSecurityPanelProps {
  org: OrgSettings;
  onUpdated: () => Promise<void>;
}

export default function OrgSecurityPanel({ org, onUpdated }: OrgSecurityPanelProps) {
  const [orgName, setOrgName] = useState(org.org_name);
  const [orgDescription, setOrgDescription] = useState(org.org_description);
  const [savingOrg, setSavingOrg] = useState(false);
  const [orgMsg, setOrgMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingOrg(true);
    setOrgMsg(null);
    try {
      const res = await fetch("/api/admin/org", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ org_name: orgName, org_description: orgDescription }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setOrgMsg({ type: "err", text: data.error || "Failed to update organization" });
      } else {
        setOrgMsg({ type: "ok", text: "Organization details updated! Visible on forms & admin header." });
        await onUpdated();
      }
    } catch {
      setOrgMsg({ type: "err", text: "Network error" });
    } finally {
      setSavingOrg(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    if (newPassword !== confirmPassword) {
      setPwdMsg({ type: "err", text: "New passwords do not match" });
      return;
    }
    if (newPassword.length < 4) {
      setPwdMsg({ type: "err", text: "Password must be at least 4 characters" });
      return;
    }
    setSavingPwd(true);
    try {
      const res = await fetch("/api/admin/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setPwdMsg({ type: "err", text: data.error || "Failed to update password" });
      } else {
        setPwdMsg({ type: "ok", text: "Admin password updated successfully!" });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      setPwdMsg({ type: "err", text: "Network error" });
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Organization Details */}
      <form
        onSubmit={handleSaveOrg}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Organization Profile</h2>
            <p className="text-xs text-slate-500">
              Shown in the header of all public forms and the admin portal
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Organization Name
            </label>
            <input
              type="text"
              required
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="e.g. Umiya Enterprise"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Organization Description
            </label>
            <textarea
              rows={3}
              value={orgDescription}
              onChange={(e) => setOrgDescription(e.target.value)}
              placeholder="Short tagline or instructions shown in the header..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          {orgMsg && (
            <div
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                orgMsg.type === "ok"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-rose-50 text-rose-700 border border-rose-200"
              }`}
            >
              {orgMsg.type === "ok" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{orgMsg.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={savingOrg}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingOrg ? "Saving..." : "Save Organization Details"}
          </button>
        </div>
      </form>

      {/* Update Admin Password */}
      <form
        onSubmit={handleUpdatePassword}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Admin Security</h2>
            <p className="text-xs text-slate-500">
              Update your admin login password anytime
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              New Password
            </label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          {pwdMsg && (
            <div
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                pwdMsg.type === "ok"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-rose-50 text-rose-700 border border-rose-200"
              }`}
            >
              {pwdMsg.type === "ok" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{pwdMsg.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={savingPwd}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {savingPwd ? "Updating..." : "Update Admin Password"}
          </button>
        </div>
      </form>
    </div>
  );
}
