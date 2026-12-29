/**
 * Saves a file. Touch devices get the share sheet so iOS can put it in Files. If the
 * share is refused, it falls back to a download. Returns false if the user cancelled.
 */
export async function saveFile(name: string, text: string): Promise<boolean> {
  const file = new File([text], name, { type: 'application/json' })
  if (
    matchMedia('(pointer: coarse)').matches &&
    navigator.canShare?.({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (error) {
      // Cancelled by the user
      if ((error as Error).name === 'AbortError') return false
    }
  }
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
