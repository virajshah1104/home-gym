/** Option lists for schemas, forms and prompts. Keys are stored; values are shown. */
export function keysOf<T extends object>(labels: T) {
  return Object.keys(labels) as [keyof T & string, ...(keyof T & string)[]]
}
