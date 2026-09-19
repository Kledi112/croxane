export type SettingsSectionId = "account" | "appearance" | "croxane" | "mcp";

export function parseSettingsSection(
  value: string | undefined,
): SettingsSectionId {
  if (
    value === "appearance" ||
    value === "croxane" ||
    value === "account" ||
    value === "mcp"
  ) {
    return value;
  }
  return "account";
}
