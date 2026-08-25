export interface TagOption {
  value: string;
  label: string;
  color: string;
}

export const tagOptions: TagOption[] = [
  { value: "intermediate", label: "中級山", color: "#ad864c" },
  { value: "high", label: "高山", color: "#ad864c" },
  { value: "intermediate_to_high", label: "中級山上高山", color: "#ad864c" },
  { value: "knowledge", label: "知識", color: "#ad864c" },
  { value: "outdoor", label: "戶外專題", color: "#ad864c" },
  { value: "greek", label: "溯溪", color: "#ad864c" },
  { value: "climb", label: "攀岩", color: "#ad864c" },
  { value: "diary", label: "日常隨筆", color: "#ad864c" },
];

export function tagLabel(value: string): string {
  return tagOptions.find((t) => t.value === value)?.label ?? value;
}
