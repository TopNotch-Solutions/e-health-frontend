import { nurse as c } from '../../nurse/styles/nurseClasses';

export default function DoctorRoutingSection({
  vitalsReady,
  vitalsRequiredMessage = 'Enter required vitals',
  onSend,
  sending,
  idPrefix = 'eu',
}) {
  const canSend = vitalsReady && !sending;

  return (
    <section className={c.sectionPanel} aria-labelledby={`${idPrefix}-doctor-heading`}>
      <h3 id={`${idPrefix}-doctor-heading`} className={c.sectionTitle}>
        Send to hospital doctor
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        After triage, send the patient to the hospital doctor. The doctor decides ward admission
        or discharge.
      </p>
      {!vitalsReady ? (
        <p className={`${c.hint} mt-3 text-amber-800`}>
          {vitalsRequiredMessage} before sending to the hospital doctor.
        </p>
      ) : null}
      <button
        type="button"
        className={`${c.btnAction} ${c.btnLab} mt-4 max-w-md`}
        disabled={!canSend}
        onClick={onSend}
      >
        {sending ? 'Sending…' : 'Send to hospital doctor'}
      </button>
    </section>
  );
}
