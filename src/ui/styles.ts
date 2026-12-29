const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-semibold select-none transition-[scale,filter,background-color] duration-100 active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100 motion-reduce:transition-none'
const outlined = `${base} border border-line bg-surface active:bg-line disabled:active:bg-surface`

export const buttonClass = {
  primary: `${base} bg-accent text-on-accent shadow-sm active:brightness-90`,
  secondary: `${outlined} text-fg`,
  danger: `${outlined} text-danger`,
}
export type ButtonVariant = keyof typeof buttonClass

// 16px text stops iOS Safari zooming in when a field is focused. No width here, so
// callers can size fields; in a column they stretch to full width anyway.
export const inputClass =
  'min-h-11 min-w-0 rounded-xl border border-line bg-bg px-3 text-base text-fg placeholder:text-muted/60'
