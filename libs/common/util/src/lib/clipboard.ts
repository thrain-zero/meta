/**
 * Copies text, falling back to the older browser method when the modern one is
 * blocked or missing (for example when the site is opened over plain http from
 * another device). Resolves to whether the text was copied, and never throws.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    area.readOnly = true
    area.style.position = 'fixed'
    area.style.opacity = '0'
    // Inside an open dialog, focus is not allowed to leave that dialog.
    const parent =
      document.activeElement?.closest('[role="dialog"]') ?? document.body
    parent.appendChild(area)
    area.select()
    try {
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      area.remove()
    }
  }
}
