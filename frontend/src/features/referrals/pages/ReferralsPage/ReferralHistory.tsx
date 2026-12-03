import { useEffect, useRef, useState } from 'react'
import { listReferralHistory, type StatusHistoryEntry } from '../../api/referralsApi'

export function ReferralHistory({ referralId, onClose }: {
  referralId: string
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [entries, setEntries] = useState<StatusHistoryEntry[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    listReferralHistory(referralId, controller.signal).then(
      (history) => {
        if (!controller.signal.aborted) setEntries(history)
      },
      (reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : 'Try again.')
        }
      },
    )
    return () => controller.abort()
  }, [referralId])

  return (
    <dialog
      className="referral-history"
      ref={dialog}
      aria-labelledby="referral-history-heading"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className="referral-history-header">
        <h2 id="referral-history-heading">Status history for {referralId}</h2>
        <button type="button" onClick={onClose}>Close</button>
      </div>
      {error && <p role="alert">Could not load status history. {error}</p>}
      {!error && entries === null && <p role="status">Loading status history…</p>}
      {entries?.length === 0 && <p>No status changes recorded.</p>}
      {entries && entries.length > 0 && (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Changed at</th>
                <th scope="col">Staff user ID</th>
                <th scope="col">Previous status</th>
                <th scope="col">New status</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.audit_entry_id}>
                  <td><time dateTime={entry.occurred_at}>{new Date(entry.occurred_at).toLocaleString()}</time></td>
                  <td>{entry.actor_user_id}</td>
                  <td>{entry.old_status}</td>
                  <td>{entry.new_status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </dialog>
  )
}
