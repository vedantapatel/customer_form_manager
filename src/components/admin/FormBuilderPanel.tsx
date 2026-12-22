"use client";

import React, { useEffect, useState } from "react";
import { FIELD_TYPE_META, FieldType, FormField, FormRecord } from "@/lib/types";
import {
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  Save,
  ExternalLink,
  CheckCircle2,
  Star,
  Globe,
  Link2,
  FilePlus2,
} from "lucide-react";

interface FormBuilderPanelProps {
  forms: FormRecord[];
  onRefreshDashboard: () => Promise<void>;
}

export default function FormBuilderPanel({ forms, onRefreshDashboard }: FormBuilderPanelProps) {
  const [selectedFormId, setSelectedFormId] = useState<string>(forms[0]?.id || "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isDefault, setIsDefault] = useState(false);
  const [allowMultiple, setAllowMultiple] = useState(true);
  const [submitButtonText, setSubmitButtonText] = useState("Submit Response");
  const [successMessage, setSuccessMessage] = useState("Thank you! Your response has been submitted.");
  const [fields, setFields] = useState<FormField[]>([]);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [creatingForm, setCreatingForm] = useState(false);
  const [newFormTitle, setNewFormTitle] = useState("");
  const [showNewModal, setShowNewModal] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const selectedForm = forms.find((f) => f.id === selectedFormId) || forms[0] || null;

  useEffect(() => {
    if (selectedForm) {
      setSelectedFormId(selectedForm.id);
      setTitle(selectedForm.title);
      setDescription(selectedForm.description || "");
      setIsActive(selectedForm.is_active);
      setIsDefault(selectedForm.is_default);
      setAllowMultiple(selectedForm.allow_multiple_submissions ?? true);
      setSubmitButtonText(selectedForm.submit_button_text || "Submit Response");
      setSuccessMessage(
        selectedForm.success_message || "Thank you! Your response has been submitted."
      );
      setFields(
        (selectedForm.fields || []).map((f) => ({
          ...f,
          allow_duplicate: f.allow_duplicate ?? true,
          options: Array.isArray(f.options) ? f.options : [],
        }))
      );
    }
  }, [selectedForm?.id, forms]);

  const handleCreateForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFormTitle.trim()) return;
    setCreatingForm(true);
    try {
      const res = await fetch("/api/admin/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newFormTitle.trim(),
          description: "",
          is_default: forms.length === 0,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setNewFormTitle("");
        setShowNewModal(false);
        await onRefreshDashboard();
        if (data.form_id) setSelectedFormId(data.form_id);
      }
    } finally {
      setCreatingForm(false);
    }
  };

  const handleToggleActive = async (form: FormRecord) => {
    await fetch(`/api/admin/forms/${form.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !form.is_active }),
    });
    await onRefreshDashboard();
  };

  const handleDeleteForm = async (formId: string) => {
    if (!confirm("Delete this form and all its submissions permanently?")) return;
    await fetch(`/api/admin/forms/${formId}`, { method: "DELETE" });
    await onRefreshDashboard();
  };

  const addField = (type: FieldType) => {
    const meta = FIELD_TYPE_META.find((m) => m.type === type);
    const newField: FormField = {
      id: crypto.randomUUID(),
      label: meta ? `${meta.label} Question` : "New Question",
      field_type: type,
      placeholder: "",
      help_text: "",
      required: false,
      allow_duplicate: true,
      options: meta?.hasOptions ? ["Option 1", "Option 2"] : [],
      sort_order: fields.length,
    };
    setFields((prev) => [...prev, newField]);
  };

  const updateField = (idx: number, patch: Partial<FormField>) => {
    setFields((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    setFields((prev) => {
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  const duplicateField = (idx: number) => {
    const src = fields[idx];
    const clone: FormField = {
      ...src,
      id: crypto.randomUUID(),
      label: `${src.label} (Copy)`,
      options: [...(src.options || [])],
    };
    setFields((prev) => [...prev.slice(0, idx + 1), clone, ...prev.slice(idx + 1)]);
  };

  const removeField = (idx: number) => {
    setFields((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveAll = async () => {
    if (!selectedForm) return;
    setSaving(true);
    setSavedNotice(null);
    try {
      await fetch(`/api/admin/forms/${selectedForm.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          is_active: isActive,
          is_default: isDefault,
          allow_multiple_submissions: allowMultiple,
          submit_button_text: submitButtonText,
          success_message: successMessage,
        }),
      });

      await fetch(`/api/admin/forms/${selectedForm.id}/fields`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields }),
      });

      await onRefreshDashboard();
      setSavedNotice("Form saved & published!");
      setTimeout(() => setSavedNotice(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const copyFormLink = (form: FormRecord) => {
    const path = form.is_default ? "/" : `/f/${form.slug}`;
    const url = `${window.location.origin}${path}`;
    navigator.clipboard.writeText(url);
    setCopiedSlug(form.id);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Sidebar: Multiple Forms List */}
      <aside className="lg:col-span-4 xl:col-span-3 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Your Forms ({forms.length})
          </h2>
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            New Form
          </button>
        </div>

        <div className="space-y-2">
          {forms.map((form) => {
            const active = form.id === selectedForm?.id;
            return (
              <div
                key={form.id}
                onClick={() => setSelectedFormId(form.id)}
                className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                  active
                    ? "border-indigo-500 bg-white shadow-md ring-2 ring-indigo-100"
                    : "border-slate-200 bg-white/80 hover:border-slate-300 hover:bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900">{form.title}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {form.is_default && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                          <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                          Home Default
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleActive(form);
                        }}
                        title="Click to toggle Active / Inactive"
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                          form.is_active
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                        }`}
                      >
                        {form.is_active ? "Active" : "Inactive"}
                      </button>
                      <span className="text-[11px] text-slate-500">
                        {form.submission_count ?? 0} responses
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      copyFormLink(form);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    <Link2 className="h-3 w-3" />
                    {copiedSlug === form.id ? "Copied Link!" : "Copy Link"}
                  </button>

                  {forms.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteForm(form.id);
                      }}
                      className="text-slate-400 hover:text-rose-600"
                      title="Delete form"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Main Builder Area */}
      <section className="lg:col-span-8 xl:col-span-9 space-y-5">
        {!selectedForm ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center">
            <p className="text-sm text-slate-500">Create a form to start building.</p>
          </div>
        ) : (
          <>
            {/* Sticky Save & Preview Bar */}
            <div className="sticky top-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/95 px-5 py-3.5 shadow-md backdrop-blur-md">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-slate-900">Editing: {title}</span>
                {savedNotice && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {savedNotice}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <a
                  href={isDefault ? "/" : `/f/${selectedForm.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Preview Form
                </a>
                <button
                  type="button"
                  onClick={handleSaveAll}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-xs font-semibold text-white shadow-sm transition hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Form"}
                </button>
              </div>
            </div>

            {/* Form Title & Settings Card */}
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="h-2 bg-gradient-to-r from-indigo-600 to-violet-600" />
              <div className="p-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Form Name
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Form Title"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-base font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Submit Button Label
                    </label>
                    <input
                      type="text"
                      value={submitButtonText}
                      onChange={(e) => setSubmitButtonText(e.target.value)}
                      placeholder="Submit Response"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Form Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Instructions for users filling out this form..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Thank You Message (After Submit)
                  </label>
                  <input
                    type="text"
                    value={successMessage}
                    onChange={(e) => setSuccessMessage(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-1">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="h-4 w-4 rounded accent-indigo-600"
                    />
                    <Globe className="h-3.5 w-3.5 text-emerald-600" />
                    Form Published (Accepting Responses)
                  </label>

                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={isDefault}
                      onChange={(e) => setIsDefault(e.target.checked)}
                      className="h-4 w-4 rounded accent-indigo-600"
                    />
                    <Star className="h-3.5 w-3.5 text-amber-500" />
                    Set as Main Home URL Form (/)
                  </label>

                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={allowMultiple}
                      onChange={(e) => setAllowMultiple(e.target.checked)}
                      className="h-4 w-4 rounded accent-indigo-600"
                    />
                    Allow Same User Multiple Submissions
                  </label>
                </div>
              </div>
            </div>

            {/* Fields List */}
            <div className="space-y-4">
              {fields.map((field, idx) => {
                const meta = FIELD_TYPE_META.find((m) => m.type === field.field_type);
                return (
                  <div
                    key={field.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex-1 min-w-[220px]">
                        <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Question #{idx + 1}
                        </label>
                        <input
                          type="text"
                          value={field.label}
                          onChange={(e) => updateField(idx, { label: e.target.value })}
                          placeholder="Enter question title"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div className="w-48">
                        <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Field Type
                        </label>
                        <select
                          value={field.field_type}
                          onChange={(e) => {
                            const nextType = e.target.value as FieldType;
                            const nextMeta = FIELD_TYPE_META.find((m) => m.type === nextType);
                            updateField(idx, {
                              field_type: nextType,
                              options:
                                nextMeta?.hasOptions && (!field.options || field.options.length === 0)
                                  ? ["Option 1", "Option 2"]
                                  : field.options,
                            });
                          }}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
                        >
                          {FIELD_TYPE_META.map((m) => (
                            <option key={m.type} value={m.type}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Suggestion / Helper Text & Placeholder */}
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          Suggestion Text (Small dark letters below question)
                        </label>
                        <input
                          type="text"
                          value={field.help_text}
                          onChange={(e) => updateField(idx, { help_text: e.target.value })}
                          placeholder="e.g. Enter your full name as per ID"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          Input Placeholder (Hint inside box)
                        </label>
                        <input
                          type="text"
                          value={field.placeholder}
                          onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                          placeholder="e.g. Rajesh Patel"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Options Editor for Radio, Checkbox, Dropdown */}
                    {meta?.hasOptions && (
                      <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                        <div className="mb-2 text-xs font-semibold text-slate-600">Options</div>
                        <div className="space-y-2">
                          {(field.options || []).map((opt, optIdx) => (
                            <div key={optIdx} className="flex items-center gap-2">
                              <input
                                type="text"
                                value={opt}
                                onChange={(e) => {
                                  const nextOpts = [...(field.options || [])];
                                  nextOpts[optIdx] = e.target.value;
                                  updateField(idx, { options: nextOpts });
                                }}
                                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const nextOpts = (field.options || []).filter(
                                    (_, i) => i !== optIdx
                                  );
                                  updateField(idx, { options: nextOpts });
                                }}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateField(idx, {
                                options: [
                                  ...(field.options || []),
                                  `Option ${(field.options?.length || 0) + 1}`,
                                ],
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add Option
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Field Footer Controls */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <div className="flex flex-wrap items-center gap-5">
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={field.required}
                            onChange={(e) => updateField(idx, { required: e.target.checked })}
                            className="h-4 w-4 rounded accent-indigo-600"
                          />
                          Required
                        </label>

                        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={field.allow_duplicate === false}
                            onChange={(e) =>
                              updateField(idx, { allow_duplicate: !e.target.checked })
                            }
                            className="h-4 w-4 rounded accent-indigo-600"
                          />
                          Unique Value Only (No Duplicates)
                        </label>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveField(idx, -1)}
                          disabled={idx === 0}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          title="Move Up"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveField(idx, 1)}
                          disabled={idx === fields.length - 1}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          title="Move Down"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateField(idx)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                          title="Duplicate"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeField(idx)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete Question"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add Question Palette */}
            <div className="rounded-3xl border border-dashed border-indigo-300 bg-indigo-50/40 p-5">
              <div className="mb-3 text-xs font-bold uppercase tracking-wider text-indigo-800">
                + Add Question Field
              </div>
              <div className="flex flex-wrap gap-2">
                {FIELD_TYPE_META.map((m) => (
                  <button
                    key={m.type}
                    type="button"
                    onClick={() => addField(m.type)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-xs transition hover:border-indigo-500 hover:bg-indigo-600 hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </section>

      {/* New Form Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setShowNewModal(false)}
        >
          <form
            onSubmit={handleCreateForm}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Create New Form</h3>
            <p className="mt-1 text-xs text-slate-500">
              Give your new form a name. You can customize all questions next.
            </p>
            <input
              type="text"
              required
              autoFocus
              value={newFormTitle}
              onChange={(e) => setNewFormTitle(e.target.value)}
              placeholder="e.g. Customer Feedback Form"
              className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingForm}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {creatingForm ? "Creating..." : "Create Form"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
