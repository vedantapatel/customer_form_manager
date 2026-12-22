import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { FormRecord, OrgSettings } from "@/lib/types";
import PublicFormView from "@/components/PublicFormView";

export const dynamic = "force-dynamic";

export default async function FormBySlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const { data: orgData } = await supabase
    .from("org_settings")
    .select("*")
    .eq("id", 1)
    .single();

  const org: OrgSettings = orgData || {
    id: 1,
    org_name: "Umiya Enterprise",
    org_description: "Please complete the form below.",
  };

  const { data: activeForms } = await supabase
    .from("forms")
    .select("id, title, slug, description, is_active, is_default, allow_multiple_submissions, summary_field_ids, submit_button_text, success_message")
    .eq("is_active", true)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true });

  const targetForm = (activeForms || []).find((f) => f.slug === slug);
  if (!targetForm) {
    notFound();
  }

  const { data: fields } = await supabase
    .from("form_fields")
    .select("*")
    .eq("form_id", targetForm.id)
    .order("sort_order", { ascending: true });

  const fullForm: FormRecord = {
    ...targetForm,
    fields: fields || [],
  };

  return (
    <PublicFormView
      org={org}
      form={fullForm}
      allActiveForms={(activeForms || []).map((f) => ({
        id: f.id,
        title: f.title,
        slug: f.slug,
        is_default: f.is_default,
      }))}
    />
  );
}
