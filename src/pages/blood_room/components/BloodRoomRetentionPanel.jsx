import { useEffect, useState } from 'react';
import { confirmAction } from '../../../utils/confirmAction';
import { disposeBloodRoomSample, getBloodRoomRetention } from '../../../api/bloodRoom';
import { IntakeInput } from '../../nurse/components/IntakeField';
import { nurse as c } from '../../nurse/styles/nurseClasses';
import { patientDisplayName, formatPatientId } from '../../nurse/nurseQueueUtils';

export default function BloodRoomRetentionPanel() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [barcodeById, setBarcodeById] = useState({});
  const [busyId, setBusyId] = useState(null);

  async function load() {
    setError('');
    try {
      const data = await getBloodRoomRetention();
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load retention rack');
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDispose(sample) {
    const barcode = (barcodeById[sample.id] || '').trim();
    if (!barcode) {
      setError('Scan the matching barcode before disposal.');
      return;
    }
    if (!(await confirmAction({
      title: 'Dispose biohazard?',
      text: `Scan-match ${sample.barcode} and discard the sample safely?`,
      confirmButtonText: 'Log disposal',
    }))) return;
    setBusyId(sample.id);
    setError('');
    try {
      await disposeBloodRoomSample(sample.id, barcode, 'Biohazard disposal logged');
      await load();
    } catch (err) {
      setError(err.message || 'Disposal failed');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="js-clinical-workspace min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
      <section className={c.sectionPanel}>
        <h3 className={c.sectionTitle}>2C. Post-test retention</h3>
        <p className="mt-1 text-sm text-slate-600">
          Hold labeled tubes in the retention rack (24–48h) so they remain available if a re-test is needed.
        </p>
        {loading ? <p className={`${c.hint} mt-3`}>Loading rack…</p> : null}
        {error ? <p className={`${c.hint} mt-3 text-red-600`} role="alert">{error}</p> : null}
        {!loading && rows.length === 0 ? (
          <p className={`${c.hint} mt-3`}>No retained samples.</p>
        ) : null}
        <ul className="mt-4 space-y-3">
          {rows.map((sample) => {
            const patient = sample.order?.visit?.patient;
            const ready = sample.retained_until && new Date(sample.retained_until) <= new Date();
            return (
              <li key={sample.id} className="rounded-lg border border-slate-200 p-3">
                <p className="font-semibold text-slate-800">{patientDisplayName(patient)}</p>
                <p className="text-xs text-slate-500">{formatPatientId(patient)}</p>
                <p className="mt-1 font-mono text-lg font-bold tracking-widest text-rose-800">{sample.barcode}</p>
                <p className="text-sm text-slate-600">
                  Retain until {sample.retained_until ? new Date(sample.retained_until).toLocaleString() : '—'}
                  {ready ? ' · ready for disposal' : ' · still in window'}
                </p>
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <div className="min-w-[180px] flex-1">
                    <IntakeInput
                      id={`disp-${sample.id}`}
                      label="2D. Scan barcode to dispose"
                      value={barcodeById[sample.id] || ''}
                      onChange={(e) => setBarcodeById((prev) => ({ ...prev, [sample.id]: e.target.value }))}
                      className={c.input}
                    />
                  </div>
                  <button
                    type="button"
                    className={`${c.btnAction} bg-rose-700 text-white hover:bg-rose-800 sm:w-auto`}
                    disabled={busyId === sample.id || !ready}
                    onClick={() => handleDispose(sample)}
                  >
                    Log biohazard disposal
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
