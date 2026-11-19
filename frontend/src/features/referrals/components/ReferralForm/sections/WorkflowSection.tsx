import { FormControl } from '../../FormControl/FormControl'
import { WORKFLOW_STATUSES, type WorkflowStatus } from '../../../model/referral'
import type { ReferralFormSectionProps } from '../ReferralForm.types'

export function WorkflowSection({ form, updateField }: ReferralFormSectionProps) {
  return (
    <section className="form-section" aria-labelledby="workflow-heading">
      <div className="section-heading">
        <span className="section-number">4</span>
        <div>
          <h2 id="workflow-heading">Workflow &amp; follow-up</h2>
          <p>Record ownership, timing, next action, and possible matches.</p>
        </div>
      </div>
      <div className="field-grid">
        <FormControl label="Workflow status" name="workflow-status" required>
          <select id="workflow-status" onChange={(event) => updateField('workflowStatus', event.target.value as WorkflowStatus)} value={form.workflowStatus}>
            {WORKFLOW_STATUSES.map((status) => <option key={status}>{status}</option>)}
          </select>
        </FormControl>
        <FormControl label="Assigned coordinator" name="assigned-coordinator" onChange={(value) => updateField('assignedCoordinator', value)} optional value={form.assignedCoordinator} />
        <FormControl label="Last follow-up date" name="last-follow-up-date" onChange={(value) => updateField('lastFollowUpDate', value)} optional type="date" value={form.lastFollowUpDate} />
        <FormControl label="Days open" name="days-open" onChange={(value) => updateField('daysOpen', value)} required type="number" value={form.daysOpen} />
        <FormControl label="Next action" name="next-action" onChange={(value) => updateField('nextAction', value)} optional value={form.nextAction} />
        <FormControl label="Ready date" name="ready-date" onChange={(value) => updateField('readyDate', value)} optional type="date" value={form.readyDate} />
        <FormControl label="Days to ready" name="days-to-ready" onChange={(value) => updateField('daysToReady', value)} optional type="number" value={form.daysToReady} />
        <FormControl label="Possible match referral ID" name="possible-match-referral-id" onChange={(value) => updateField('possibleMatchReferralId', value)} optional value={form.possibleMatchReferralId} />
      </div>
    </section>
  )
}
