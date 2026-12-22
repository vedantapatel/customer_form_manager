"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { FormField, FormRecord, OrgSettings } from "@/lib/types";
import {
  ShieldCheck,
  CheckCircle2,
  Send,
  Star,
  AlertCircle,
  Sparkles,
  FileText,
  ChevronDown,
} from "lucide-react";

interface PublicFormViewProps {
  org: OrgSettings;
  form: FormRecord | null;
  allActiveForms: { id: string; title: string; slug: string; is_default: boolean }[];
}

export default function PublicFormView({ org, form, allActiveForms }: PublicFormViewProps) {
  const [answers, setAnswers] = useState<Record<string, string | string[] | number>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);

  useEffect(() => {
    if (!form || form.allow_multiple_submissions !== false) {
      setAlreadySubmitted(false);
      return;
    }
    try {
      const raw = localStorage.getItem("umiya_submitted_forms");
      const list: string[] = raw ? JSON.parse(raw) : [];
      setAlreadySubmitted(list.includes(form.id));
    } catch {
      setAlreadySubmitted(false);
    }
  }, [form?.id, form?.allow_multiple_submissions]);

  const setFieldValue = (fieldId: string, value: string | string[] | number) => {
    setAnswers((prev) => ({ ...prev, [fieldId]: value }));
    if (errors[fieldId]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
    }
  };

  const toggleCheckbox = (fieldId: string, option: string) => {
    const current = Array.isArray(answers[fieldId]) ? (answers[fieldId] as string[]) : [];
    const next = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    setFieldValue(fieldId, next);
  };

  const validate = (): boolean => {
    if (!form) return false;
    const nextErrors: Record<string, string> = {};
    for (const field of form.fields) {
      const val = answers[field.id];
      if (field.required) {
        const isEmpty =
          val === undefined ||
          val === null ||
          val === "" ||
          (Array.isArray(val) && val.length === 0) ||
          (field.field_type === "rating" && Number(val) === 0);
        if (isEmpty) {
          nextErrors[field.id] = "This field is required";
          continue;
        }
      }
      if (field.field_type === "email" && typeof val === "string" && val.trim() !== "") {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(val.trim())) {
          nextErrors[field.id] = "Please enter a valid email address";
        }
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSubmitError(null);

    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc("submit_form_response", {
        p_form_id: form.id,
        p_answers: answers,
      });

      if (error) {
        setSubmitError(error.message || "Failed to submit form. Please try again.");
      } else if (!data?.ok) {
        if (Array.isArray(data?.duplicate_field_ids) && data.duplicate_field_ids.length > 0) {
          const dupErrors: Record<string, string> = {};
          for (const fid of data.duplicate_field_ids) {
            dupErrors[fid] = "This value has already been submitted. Duplicate entries are not allowed.";
          }
          setErrors((prev) => ({ ...prev, ...dupErrors }));
          setSubmitError("Some fields contain values that were already submitted.");
        } else {
          setSubmitError(data?.error || "Failed to submit form.");
        }
      } else {
        if (form.allow_multiple_submissions === false) {
          try {
            const raw = localStorage.getItem("umiya_submitted_forms");
            const list: string[] = raw ? JSON.parse(raw) : [];
            if (!list.includes(form.id)) {
              localStorage.setItem("umiya_submitted_forms", JSON.stringify([...list, form.id]));
            }
            setAlreadySubmitted(true);
          } catch {
            // ignore storage errors
          }
        }
        setSubmitted(true);
        setAnswers({});
      }
    } catch {
      setSubmitError("Network error while submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-200">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {org.org_name}
              </h1>
              {org.org_description && (
                <p className="truncate text-xs text-slate-600 sm:text-sm">
                  {org.org_description}
                </p>
              )}
            </div>
          </div>

          <Link
            href="/admin"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-900 px-3.5 py-2 text-xs font-semibold tracking-wide text-white shadow-sm transition hover:bg-indigo-600 hover:border-indigo-600 sm:px-4"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>FOR ADMIN</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Form Switcher on Home Screen when multiple active forms exist */}
        {allActiveForms.length > 1 && form && (
          <div className="mb-6 rounded-2xl border border-indigo-200/80 bg-white p-4 shadow-sm">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-700">
              <FileText className="h-4 w-4" />
              <span>Select a Form ({allActiveForms.length} Available)</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {allActiveForms.map((item) => {
                const isCurrent = item.id === form.id;
                return (
                  <Link
                    key={item.id}
                    href={item.is_default ? "/" : `/f/${item.slug}`}
                    className={`rounded-xl border px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                      isCurrent
                        ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60"
                    }`}
                  >
                    {item.title}
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {!form ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <FileText className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">No Active Form Available</h2>
            <p className="mt-2 text-sm text-slate-600">
              The administrator has not published an active form yet. Please check back later.
            </p>
          </div>
        ) : submitted || alreadySubmitted ? (
          <div className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-lg shadow-emerald-100/50">
            <div className="h-2 bg-gradient-to-r from-emerald-500 to-teal-500" />
            <div className="p-8 text-center sm:p-12">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900">
                {alreadySubmitted && !submitted ? "Already Submitted" : "Response Recorded!"}
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600">
                {alreadySubmitted && !submitted
                  ? "You have already submitted this form. Multiple submissions are disabled for this form."
                  : form.success_message}
              </p>
              {form.allow_multiple_submissions !== false && (
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-7 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-600"
                >
                  Submit Another Response
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Form Header Card */}
            <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-sm">
              <div className="h-2.5 bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-500" />
              <div className="p-6 sm:p-8">
                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                  {org.org_name}
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  {form.title}
                </h2>
                {form.description && (
                  <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                    {form.description}
                  </p>
                )}
                <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span className="font-semibold text-rose-500">*</span> Indicates required question
                </div>
              </div>
            </div>

            {/* Form Fields */}
            {form.fields.map((field: FormField) => (
              <div
                key={field.id}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition sm:p-6 ${
                  errors[field.id]
                    ? "border-rose-300 ring-2 ring-rose-100"
                    : "border-slate-200/90 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100"
                }`}
              >
                <label className="block text-base font-semibold text-slate-900">
                  {field.label}
                  {field.required && <span className="ml-1 text-rose-500">*</span>}
                </label>

                {/* Suggestion / Helper text in small dark letters */}
                {field.help_text && (
                  <p className="mt-1 text-xs font-medium text-slate-700/80">
                    {field.help_text}
                  </p>
                )}

                <div className="mt-3.5">
                  {field.field_type === "short_text" && (
                    <input
                      type="text"
                      value={(answers[field.id] as string) || ""}
                      onChange={(e) => setFieldValue(field.id, e.target.value)}
                      placeholder={field.placeholder || "Your answer"}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-indigo-500 focus:bg-white focus:outline-none"
                    />
                  )}

                  {field.field_type === "long_text" && (
                    <textarea
                      rows={4}
                      value={(answers[field.id] as string) || ""}
                      onChange={(e) => setFieldValue(field.id, e.target.value)}
                      placeholder={field.placeholder || "Write your detailed answer..."}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-500 focus:border-indigo-500 focus:bg-white focus:outline-none"
                    />
                  )}

                  {field.field_type === "email" && (
                    <input
                      type="email"
                      value={(answers[field.id] as string) || ""}
                      onChange={(e) => setFieldValue(field.id, e.target.value)}
                      placeholder={field.placeholder || "name@example.com"}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-indigo-500 focus:bg-white focus:outline-none"
                    />
                  )}

                  {field.field_type === "phone" && (
                    <input
                      type="tel"
                      value={(answers[field.id] as string) || ""}
                      onChange={(e) => setFieldValue(field.id, e.target.value)}
                      placeholder={field.placeholder || "+91 98765 43210"}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-indigo-500 focus:bg-white focus:outline-none"
                    />
                  )}

                  {field.field_type === "number" && (
                    <input
                      type="number"
                      value={(answers[field.id] as string) || ""}
                      onChange={(e) => setFieldValue(field.id, e.target.value)}
                      placeholder={field.placeholder || "Enter a number"}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-indigo-500 focus:bg-white focus:outline-none"
                    />
                  )}

                  {field.field_type === "date" && (
                    <input
                      type="date"
                      value={(answers[field.id] as string) || ""}
                      onChange={(e) => setFieldValue(field.id, e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none sm:max-w-xs"
                    />
                  )}

                  {field.field_type === "dropdown" && (
                    <div className="relative">
                      <select
                        value={(answers[field.id] as string) || ""}
                        onChange={(e) => setFieldValue(field.id, e.target.value)}
                        className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 pr-10 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                      >
                        <option value="">{field.placeholder || "Select an option..."}</option>
                        {(field.options || []).map((opt, idx) => (
                          <option key={idx} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    </div>
                  )}

                  {field.field_type === "radio" && (
                    <div className="space-y-2.5">
                      {(field.options || []).map((opt, idx) => {
                        const checked = answers[field.id] === opt;
                        return (
                          <label
                            key={idx}
                            className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 text-sm transition ${
                              checked
                                ? "border-indigo-500 bg-indigo-50/60 font-medium text-indigo-950"
                                : "border-slate-200 bg-slate-50/40 text-slate-800 hover:bg-slate-50"
                            }`}
                          >
                            <input
                              type="radio"
                              name={field.id}
                              checked={checked}
                              onChange={() => setFieldValue(field.id, opt)}
                              className="h-4 w-4 accent-indigo-600"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {field.field_type === "checkbox" && (
                    <div className="space-y-2.5">
                      {(field.options || []).map((opt, idx) => {
                        const selected = Array.isArray(answers[field.id])
                          ? (answers[field.id] as string[]).includes(opt)
                          : false;
                        return (
                          <label
                            key={idx}
                            className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 text-sm transition ${
                              selected
                                ? "border-indigo-500 bg-indigo-50/60 font-medium text-indigo-950"
                                : "border-slate-200 bg-slate-50/40 text-slate-800 hover:bg-slate-50"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={() => toggleCheckbox(field.id, opt)}
                              className="h-4 w-4 rounded accent-indigo-600"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {field.field_type === "rating" && (
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => {
                        const current = Number(answers[field.id] || 0);
                        const active = star <= current;
                        return (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setFieldValue(field.id, star)}
                            className={`flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                              active
                                ? "border-amber-400 bg-amber-50 text-amber-500 shadow-sm"
                                : "border-slate-200 bg-slate-50 text-slate-400 hover:border-amber-300 hover:text-amber-400"
                            }`}
                          >
                            <Star className={`h-5 w-5 ${active ? "fill-amber-400" : ""}`} />
                          </button>
                        );
                      })}
                      {Number(answers[field.id] || 0) > 0 && (
                        <span className="ml-2 text-xs font-semibold text-slate-600">
                          {answers[field.id]} / 5
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {errors[field.id] && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors[field.id]}
                  </p>
                )}
              </div>
            ))}

            {submitError && (
              <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                <span>{submitting ? "Submitting..." : form.submit_button_text || "Submit"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAnswers({});
                  setErrors({});
                }}
                className="text-xs font-semibold text-slate-500 transition hover:text-slate-800"
              >
                Clear form
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
