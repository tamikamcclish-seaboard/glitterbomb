export interface SettingsDto {
  holdThresholdDays: number
  defaultExpectedCadenceDays: number
}

export interface UpdateSettingsDto {
  holdThresholdDays?: number
  defaultExpectedCadenceDays?: number
}
