import { nurse as c } from '../../pages/nurse/styles/nurseClasses';

/**
 * Shown on doctor consultation when the patient returns from Blood Room.
 * Matches the post-lab follow-up area of the doctor mockup (pharmacy emphasis).
 */
export default function LabReturnFollowUpPanel({
  onIssueMedication,
  showPharmacyHint = true,
}) {
  return (
    <section className={`${c.sectionPanel} border-emerald-200 bg-white`} aria-labelledby="lab-return-follow-up">
      <h3 id="lab-return-follow-up" className={c.sectionTitle}>
        Follow-up after Blood Room results
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        Review the confirmed results above, then issue medication to the pharmacy or choose another disposition.
      </p>
      {showPharmacyHint ? (
        <button
          type="button"
          className={`${c.btnAction} ${c.btnPharmacy} mt-4 max-w-md`}
          onClick={onIssueMedication}
        >
          Issue medication &amp; send to pharmacy
        </button>
      ) : null}
    </section>
  );
}
