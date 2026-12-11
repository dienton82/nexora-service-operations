import { X } from 'lucide-react'
import { createContext, useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'

export const DialogPortalContext = createContext<HTMLDialogElement | null>(null)

export function Dialog({ title, children, busy, onClose }: {
  title: string
  children: ReactNode
  busy?: boolean
  onClose: () => void
}) {
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null)
  const titleId = useId()

  useEffect(() => {
    if (!dialog) return
    const opener = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [dialog])

  return (
    <dialog ref={setDialog} className="dialog" aria-labelledby={titleId} onCancel={(event) => {
      event.preventDefault()
      if (!busy) onClose()
    }}>
      <div className="dialog-heading">
        <h2 id={titleId}>{title}</h2>
        <button className="icon-button" type="button" aria-label="Cerrar diálogo" disabled={busy} onClick={onClose}>
          <X size={19} aria-hidden="true" />
        </button>
      </div>
      <DialogPortalContext.Provider value={dialog}>{children}</DialogPortalContext.Provider>
    </dialog>
  )
}
