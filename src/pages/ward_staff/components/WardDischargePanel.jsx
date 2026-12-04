import { wst } from '../styles/wardStaffClasses';

export default function WardDischargePanel({
  dischargeNotes,
  onNotesChange,
  error,
  disabled,
  locked,
  lockedMessage,
  onDischarge,
  actionLoading,
}) {
  return (
    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
      <h4 className="text-sm font-bold text-emerald-900">Discharge patient</h4>
      <p className="mt-1 text-sm text-slate-600">
        Document the reason for discharge. The bed is freed and the visit is completed
        (or sent to billing if payment is still due).
      </p>
      {locked && lockedMessage ? (
        <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {lockedMessage}
        </p>
      ) : null}
      <label className="mt-2 block text-sm">
        <span className={wst.infoLabel}>Discharge notes (required)</span>
        <textarea
          rows={2}
          className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm ${
            error ? 'border-red-400' : 'border-slate-200'
          }`}
          value={dischargeNotes}
          onChange={(e) => onNotesChange(e.target.value)}
        />
        {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
      </label>
      <button
        type="button"
        className="mt-3 inline-flex min-h-[2.5rem] items-center justify-center rounded-lg border border-emerald-600 bg-white px-4 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60"
        disabled={disabled || locked || actionLoading}
        onClick={onDischarge}
      >
        {actionLoading ? 'Discharging…' : 'Discharge patient'}
      </button>
    </div>
  );
}
