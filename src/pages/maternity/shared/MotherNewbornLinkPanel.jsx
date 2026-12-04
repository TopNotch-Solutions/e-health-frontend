import { useEffect, useState } from 'react';
import { confirmAction } from '../../../utils/confirmAction';
import { getMaternityFamily, registerMaternityNewborn } from '../../../api/maternity';
import { nurse as c } from '../../nurse/styles/nurseClasses';

const EMPTY_FORM = {
  date_time_of_birth: '',
  sex: 'female',
  given_name: '',
  birth_weight_grams: '',
  gestation_weeks: '',
  delivery_type: '',
};

function formatDob(value) {
  if (!value) return '—';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return dt.toLocaleString();
}

export default function MotherNewbornLinkPanel({
  patientId,
  visitId,
  queueEntryId,
  motherName,
  disabled,
  onLinked,
}) {
  const [family, setFamily] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    if (!patientId) {
      setFamily(null);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    setError('');
    getMaternityFamily(patientId)
      .then((data) => {
        if (!cancelled) setFamily(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setFamily(null);
          setError(err.message || 'Could not load mother–newborn link');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [patientId]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError('');
  }

  async function handleRegister() {
    if (disabled || saving) return;
    if (!form.date_time_of_birth) {
      setError('Date and time of birth is required.');
      return;
    }
    if (!form.sex) {
      setError('Sex is required.');
      return;
    }
    const babyLabel = form.given_name.trim() || 'this newborn';
    if (!(await confirmAction({
      title: 'Link newborn to mother?',
      text: `Register ${babyLabel} as a patient and link them to ${motherName || 'this mother'}?`,
      icon: 'question',
      confirmButtonText: 'Register and link',
    }))) return;

    setSaving(true);
    setError('');
    try {
      const result = await registerMaternityNewborn({
        visit_id: visitId,
        queue_entry_id: queueEntryId,
        date_time_of_birth: form.date_time_of_birth,
        sex: form.sex,
        given_name: form.given_name.trim() || null,
        birth_weight_grams: form.birth_weight_grams || null,
        gestation_weeks: form.gestation_weeks || null,
        delivery_type: form.delivery_type.trim() || null,
      });
      const next = await getMaternityFamily(patientId);
      setFamily(next);
      setForm(EMPTY_FORM);
      const linkedName = result?.newborn?.child?.name || babyLabel;
      setError('');
      onLinked?.(linkedName);
    } catch (err) {
      setError(err.message || 'Could not register newborn');
      return null;
    } finally {
      setSaving(false);
    }
  }

  const newborns = family?.newborns || [];
  const mother = family?.mother || null;

  return (
    <section className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 shadow-sm" aria-labelledby="maternity-family-heading">
      <h3 id="maternity-family-heading" className="text-sm font-bold uppercase tracking-wide text-teal-800">
        Mother and newborn
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        Register the baby as a patient and keep them linked to the mother on this maternity stay.
      </p>

      {loading ? <p className={`${c.hint} mt-3`}>Loading family link…</p> : null}

      {mother ? (
        <p className="mt-3 rounded-lg border border-teal-200 bg-white px-3 py-2 text-sm text-slate-800">
          Mother on file:{' '}
          <span className="font-semibold">{mother.name}</span>
          {mother.patient_number ? ` · ${mother.patient_number}` : ''}
        </p>
      ) : null}

      {newborns.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {newborns.map((row) => (
            <li
              key={row.id}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
            >
              <p className="font-semibold text-teal-900">
                {row.child?.name || row.given_name || 'Newborn'}
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {[
                  row.child?.patient_number,
                  row.sex,
                  formatDob(row.date_time_of_birth),
                  row.birth_weight_grams ? `${row.birth_weight_grams} g` : null,
                  row.gestation_weeks ? `${row.gestation_weeks} weeks` : null,
                ].filter(Boolean).join(' · ')}
              </p>
            </li>
          ))}
        </ul>
      ) : (!loading ? (
        <p className="mt-3 text-sm text-slate-600">No newborn linked yet.</p>
      ) : null)}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className={c.field}>
          <span className={c.label}>Date & time of birth *</span>
          <input
            type="datetime-local"
            className={c.input}
            value={form.date_time_of_birth}
            onChange={(e) => setField('date_time_of_birth', e.target.value)}
            disabled={disabled || saving}
          />
        </label>
        <label className={c.field}>
          <span className={c.label}>Sex *</span>
          <select
            className={c.input}
            value={form.sex}
            onChange={(e) => setField('sex', e.target.value)}
            disabled={disabled || saving}
          >
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className={c.field}>
          <span className={c.label}>Given name</span>
          <input
            className={c.input}
            value={form.given_name}
            onChange={(e) => setField('given_name', e.target.value)}
            placeholder="Leave blank to use Baby"
            disabled={disabled || saving}
          />
        </label>
        <label className={c.field}>
          <span className={c.label}>Birth weight (grams)</span>
          <input
            type="number"
            min="0"
            className={c.input}
            value={form.birth_weight_grams}
            onChange={(e) => setField('birth_weight_grams', e.target.value)}
            disabled={disabled || saving}
          />
        </label>
        <label className={c.field}>
          <span className={c.label}>Gestation (weeks)</span>
          <input
            type="number"
            min="0"
            className={c.input}
            value={form.gestation_weeks}
            onChange={(e) => setField('gestation_weeks', e.target.value)}
            disabled={disabled || saving}
          />
        </label>
        <label className={c.field}>
          <span className={c.label}>Delivery type</span>
          <input
            className={c.input}
            value={form.delivery_type}
            onChange={(e) => setField('delivery_type', e.target.value)}
            placeholder="e.g. SVD, caesarean"
            disabled={disabled || saving}
          />
        </label>
      </div>

      {error ? <p className={`${c.fieldError} mt-2`} role="alert">{error}</p> : null}

      <button
        type="button"
        className={`${c.btnComplete} mt-4`}
        disabled={disabled || saving}
        onClick={handleRegister}
      >
        {saving ? 'Linking…' : 'Register newborn and link to mother'}
      </button>
    </section>
  );
}
