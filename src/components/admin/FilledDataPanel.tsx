"use client";

import React, { useEffect, useState, useCallback } from "react";
import { FormRecord, FormSubmission } from "@/lib/types";
import {
  Search,
  SlidersHorizontal,
  X,
  Trash2,
  Download,
  ChevronRight,
  Clock,
  Inbox,
  Check,
} from "lucide-react";

interface FilledDataPanelProps {
  forms: FormRecord[];
  onRefreshDashboard: () => Promise<void>;
}

function formatAnswer(val: string | string[] | number | undefined): string {
  if (val === undefined || val === null || val === "") return "—";
  if (Array.isArray(val)) return val.length > 0 ? val.join(", ") : "—";
  return String(val);
}

export default function FilledDataPanel({ forms, onRefreshDashboard }: FilledDataPanelProps) {
  const [selectedFormId, setSelectedFormId] = useState<string>(forms[0]?.id || "");
  const [submissions, setSubmissions] = useState<FormSubmission[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showColumnConfig, setShowColumnConfig] = useState(false);
  const [activeSubmission, setActiveSubmission] = useState<FormSubmission | null>(null);
  const [savingCols, setSavingCols] = useState(false);

  const selectedForm = forms.find((f) => f.id === selectedFormId) || forms[0] || null;

  useEffect(() => {
    if (!selectedFormId && forms.length > 0) {
      setSelectedFormId(forms[0].id);
    }
  }, [forms, selectedFormId]);

  const fetchSubmissions = useCallback(async (formId: string) => {
    if (!formId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/submissions?formId=${encodeURIComponent(formId)}`);
      const data = await res.json();
      if (data.ok) {
        setSubmissions(data.submissions || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedForm?.id) {
      fetchSubmissions(selectedForm.id);
      setActiveSubmission(null);
    }
  }, [selectedForm?.id, fetchSubmissions]);

  const summaryFieldIds: string[] =
    selectedForm?.summary_field_ids && selectedForm.summary_field_ids.length > 0
      ? selectedForm.summary_field_ids
      : (selectedForm?.fields.slice(0, 3).map((f) => f.id) ?? []);

  const summaryFields = (selectedForm?.fields || []).filter((f) =>
    summaryFieldIds.includes(f.id)
  );

  const toggleSummaryField = async (fieldId: string) => {
    if (!selectedForm) return;
    const current = new Set(summaryFieldIds);
    if (current.has(fieldId)) {
      current.delete(fieldId);
    } else {
      current.add(fieldId);
    }
    const nextIds = Array.from(current);
    setSavingCols(true);
    try {
      await fetch(`/api/admin/forms/${selectedForm.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ summary_field_ids: nextIds }),
      });
      await onRefreshDashboard();
    } finally {
      setSavingCols(false);
    }
  };

  const handleDeleteSubmission = async (subId: string) => {
    if (!confirm("Delete this user submission permanently?")) return;
    await fetch(`/api/admin/submissions?id=${encodeURIComponent(subId)}`, {
      method: "DELETE",
    });
    setSubmissions((prev) => prev.filter((s) => s.id !== subId));
    if (activeSubmission?.id === subId) setActiveSubmission(null);
    await onRefreshDashboard();
  };

  const filteredSubmissions = submissions.filter((sub) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return Object.values(sub.answers || {}).some((v) =>
      formatAnswer(v).toLowerCase().includes(q)
    );
  });

  const exportCsv = () => {
    if (!selectedForm || submissions.length === 0) return;
    const headers = ["Submitted At", ...selectedForm.fields.map((f) => f.label)];
    const rows = submissions.map((s) => [
      new Date(s.submitted_at).toLocaleString(),
      ...selectedForm.fields.map((f) => formatAnswer(s.answers[f.id])),
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedForm.slug}-submissions.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (forms.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm">
        <Inbox className="mx-auto mb-3 h-10 w-10 text-slate-400" />
        <h3 className="text-lg font-bold text-slate-900">No Forms Yet</h3>
        <p className="mt-1 text-sm text-slate-500">Create a form first to start collecting data.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Select Form
            </label>
            <select
              value={selectedForm?.id || ""}
              onChange={(e) => setSelectedFormId(e.target.value)}
              className="mt-0.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              {forms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.title} ({f.submission_count ?? 0})
                </option>
              ))}
            </select>
          </div>

          <div className="relative mt-4 sm:mt-0">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search user responses..."
              className="w-56 rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-64"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowColumnConfig((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              showColumnConfig
                ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Configure Single-Line Fields</span>
          </button>

          <button
            type="button"
            onClick={exportCsv}
            disabled={submissions.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Single-Line Field Visibility Configurator */}
      {showColumnConfig && selectedForm && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 shadow-sm">
          <div className="mb-2.5 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Single-Line Display Fields
              </h3>
              <p className="text-xs text-slate-600">
                Choose which fields appear on the outside single-line summary for each user
                {savingCols ? " (Saving...)" : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowColumnConfig(false)}
              className="rounded-lg p-1 text-slate-500 hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedForm.fields.map((field) => {
              const checked = summaryFieldIds.includes(field.id);
              return (
                <button
                  key={field.id}
                  type="button"
                  onClick={() => toggleSummaryField(field.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    checked
                      ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300"
                  }`}
                >
                  {checked && <Check className="h-3.5 w-3.5" />}
                  <span>{field.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Single-Line User Submissions List */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading submissions...</div>
        ) : filteredSubmissions.length === 0 ? (
          <div className="p-12 text-center">
            <Inbox className="mx-auto mb-3 h-10 w-10 text-slate-300" />
            <h3 className="text-base font-bold text-slate-800">No Submissions Found</h3>
            <p className="mt-1 text-xs text-slate-500">
              {submissions.length === 0
                ? "Nobody has submitted this form yet."
                : "No submissions match your search."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {/* Header Row */}
            <div className="hidden items-center gap-4 bg-slate-50/80 px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:flex">
              <div className="w-8 shrink-0">#</div>
              {summaryFields.map((f) => (
                <div key={f.id} className="min-w-0 flex-1 truncate">
                  {f.label}
                </div>
              ))}
              <div className="w-36 shrink-0 text-right">Submitted</div>
              <div className="w-6 shrink-0" />
            </div>

            {/* Single-line rows */}
            {filteredSubmissions.map((sub, idx) => (
              <div
                key={sub.id}
                onClick={() => setActiveSubmission(sub)}
                className="flex cursor-pointer items-center gap-4 px-5 py-3.5 transition hover:bg-indigo-50/50"
              >
                <div className="w-8 shrink-0 text-xs font-bold text-slate-400">
                  {filteredSubmissions.length - idx}
                </div>

                {summaryFields.length === 0 ? (
                  <div className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">
                    Submission #{filteredSubmissions.length - idx}
                  </div>
                ) : (
                  summaryFields.map((f, fIdx) => (
                    <div
                      key={f.id}
                      className={`min-w-0 flex-1 truncate text-sm ${
                        fIdx === 0 ? "font-semibold text-slate-900" : "text-slate-600"
                      }`}
                    >
                      {formatAnswer(sub.answers?.[f.id])}
                    </div>
                  ))
                )}

                <div className="hidden w-36 shrink-0 items-center justify-end gap-1 text-xs text-slate-500 sm:flex">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{new Date(sub.submitted_at).toLocaleDateString()}</span>
                </div>

                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Particular User Filled Form Detail Modal */}
      {activeSubmission && selectedForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setActiveSubmission(null)}
        >
          <div
            className="max-h-[88vh] w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedForm.title}</h3>
                <p className="text-xs text-slate-500">
                  Submitted on {new Date(activeSubmission.submitted_at).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDeleteSubmission(activeSubmission.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubmission(null)}
                  className="rounded-xl p-2 text-slate-500 hover:bg-slate-200/70"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {selectedForm.fields.map((field) => (
                <div
                  key={field.id}
                  className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4"
                >
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {field.label}
                  </div>
                  <div className="mt-1.5 whitespace-pre-wrap text-sm font-medium text-slate-900">
                    {formatAnswer(activeSubmission.answers?.[field.id])}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
