export function localCalendarDate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Due dates are calendar days stored as UTC dates by the API.
export function formatDueDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, { timeZone: 'UTC' })
}
