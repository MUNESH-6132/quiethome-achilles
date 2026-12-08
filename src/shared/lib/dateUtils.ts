const MS_PER_DAY = 86_400_000

function parseBirthday(birthday: string): Date | null {
  const date = new Date(birthday)
  return Number.isNaN(date.getTime()) ? null : date
}

// Birthdays are calendar dates, so compare UTC date parts against the local today.
export function calculateDaysLived(birthday: string): number {
  const birth = parseBirthday(birthday)
  if (!birth) return 0

  const now = new Date()
  const birthDay = Date.UTC(birth.getUTCFullYear(), birth.getUTCMonth(), birth.getUTCDate())
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.max(0, Math.floor((today - birthDay) / MS_PER_DAY))
}

export function isBirthday(birthday: string): boolean {
  const birth = parseBirthday(birthday)
  if (!birth) return false

  const now = new Date()
  return birth.getUTCMonth() === now.getMonth() && birth.getUTCDate() === now.getDate()
}
