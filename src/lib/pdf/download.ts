import type { ReactElement } from 'react'

export async function downloadPdfDocument(
  element: ReactElement,
  fileName: string,
): Promise<void> {
  if (typeof window === 'undefined') return

  const { pdf } = await import('@react-pdf/renderer')
  const blob = await pdf(element as never).toBlob()
  const url = URL.createObjectURL(blob)

  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`
  anchor.rel = 'noopener noreferrer'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  window.setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 1000)
}
