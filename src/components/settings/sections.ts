export type SettingsSectionId =
  | "account"
  | "appearance"
  | "credits"
  | "croxane";

export function parseSettingsSection(
  value: string | undefined,
): SettingsSectionId {
  if (
    value === "appearance" ||
    value === "credits" ||
    value === "croxane" ||
    value === "account"
  ) {
    return value;
  }
  return "account";
}
