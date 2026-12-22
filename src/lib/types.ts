export type FieldType =
  | "short_text"
  | "long_text"
  | "email"
  | "phone"
  | "number"
  | "date"
  | "radio"
  | "checkbox"
  | "dropdown"
  | "rating";

export interface OrgSettings {
  id: number;
  org_name: string;
  org_description: string;
  updated_at?: string;
}

export interface FormField {
  id: string;
  form_id?: string;
  label: string;
  field_type: FieldType;
  placeholder: string;
  help_text: string;
  required: boolean;
  allow_duplicate?: boolean;
  options: string[];
  sort_order: number;
}

export interface FormRecord {
  id: string;
  title: string;
  slug: string;
  description: string;
  is_active: boolean;
  is_default: boolean;
  allow_multiple_submissions?: boolean;
  summary_field_ids: string[];
  submit_button_text: string;
  success_message: string;
  created_at?: string;
  updated_at?: string;
  submission_count?: number;
  fields: FormField[];
}

export interface FormSubmission {
  id: string;
  form_id: string;
  answers: Record<string, string | string[] | number>;
  submitted_at: string;
}

export const FIELD_TYPE_META: {
  type: FieldType;
  label: string;
  description: string;
  hasOptions?: boolean;
}[] = [
  { type: "short_text", label: "Short Answer", description: "Single line text input" },
  { type: "long_text", label: "Paragraph", description: "Multi-line detailed text" },
  { type: "email", label: "Email", description: "Email address validation" },
  { type: "phone", label: "Phone Number", description: "Contact number input" },
  { type: "number", label: "Number", description: "Numeric values only" },
  { type: "date", label: "Date", description: "Calendar date picker" },
  { type: "radio", label: "Multiple Choice", description: "Choose one option", hasOptions: true },
  { type: "checkbox", label: "Checkboxes", description: "Select multiple options", hasOptions: true },
  { type: "dropdown", label: "Dropdown", description: "Select from a list", hasOptions: true },
  { type: "rating", label: "Rating (1–5)", description: "Star / numeric scale" },
];
