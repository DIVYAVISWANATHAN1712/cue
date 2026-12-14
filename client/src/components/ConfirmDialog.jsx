import { useId, useRef } from 'react'

export default function ConfirmDialog({ label, title, children, onConfirm, busy }) {
  const ref = useRef(null)
  const id = useId()
  return <>
    <button className="danger" disabled={busy} onClick={() => ref.current.showModal()}>{label}</button>
    <dialog ref={ref} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <p className="supporting my-4">{children}</p>
      <form method="dialog" className="actions justify-end">
        <button className="button">Cancel</button>
        <button type="button" className="button danger" onClick={() => {
          ref.current.close()
          onConfirm()
        }}>Delete</button>
      </form>
    </dialog>
  </>
}
