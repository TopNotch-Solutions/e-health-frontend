import { useEffect, useState } from 'react';
import { updateFacilityBillingFee } from '../../../api/admin';
import { admin as c } from '../styles/adminClasses';

export default function DepartmentCostEditor({ facilityId, feeKey, amount, onSaved }) {
  const [value, setValue] = useState(Number(amount ?? 0).toFixed(2));
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setValue(Number(amount ?? 0).toFixed(2));
    setReason('');
    setError('');
  }, [amount, feeKey]);

  if (!feeKey) return null;

  const parsed = value === '' ? NaN : Number(value);
  const dirty = Number.isFinite(parsed) && Math.abs(parsed - Number(amount ?? 0)) >= 0.005;

  async function save(event) {
    event.preventDefault();
    if (!dirty || !reason.trim() || parsed < 0) return;
    setSaving(true);
    setError('');
    try {
      await updateFacilityBillingFee(facilityId, feeKey, {
        amount: parsed,
        reason: reason.trim(),
      });
      setReason('');
      if (onSaved) await onSaved();
    } catch (err) {
      setError(err.message || 'Could not update departmental cost');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="mt-3 space-y-2" onSubmit={save}>
      <label className="block text-xs font-semibold text-emerald-50">
        Change private patient cost (NAD)
        <input
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          className={`${c.input} mt-1`}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label="Private patient departmental cost"
        />
      </label>
      {dirty ? (
        <>
          <textarea
            className={c.input}
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for this cost change"
            required
          />
          <button
            type="submit"
            className={c.btnSecondary}
            disabled={saving || !reason.trim() || !Number.isFinite(parsed) || parsed < 0}
          >
            {saving ? 'Saving…' : 'Save cost'}
          </button>
        </>
      ) : (
        <p className="text-xs text-emerald-100">0.00 means private patients are not billed for this department.</p>
      )}
      {error ? <p className="text-xs text-amber-100" role="alert">{error}</p> : null}
    </form>
  );
}
