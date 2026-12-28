const base =
  'inline-flex min-h-11 items-center justify-center rounded-lg px-4 font-semibold disabled:opacity-40'

export const buttonClass = {
  primary: `${base} bg-accent text-black`,
  secondary: `${base} border border-line bg-surface text-white`,
  danger: `${base} border border-line bg-surface text-red-400`,
}
export type ButtonVariant = keyof typeof buttonClass

// 16px text stops iOS Safari zooming in when a field is focused. No width here, so
// callers can size fields; in a column they stretch to full width anyway.
export const inputClass =
  'min-h-11 min-w-0 rounded-lg border border-line bg-bg px-3 text-base text-white placeholder:text-muted/60'
