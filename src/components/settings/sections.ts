export type SettingsSectionId = "account" | "appearance" | "croxane";

export function parseSettingsSection(
  value: string | undefined,
): SettingsSectionId {
  if (value === "appearance" || value === "croxane" || value === "account") {
    return value;
  }
  return "account";
}
