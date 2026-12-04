import { useEffect, useMemo, useState } from 'react';
import { confirmAction } from '../../../utils/confirmAction';
import {
  collectBloodRoomSample,
  rejectBloodRoomSample,
  scanBloodRoomBarcode,
  publishBloodRoomResults,
} from '../../../api/bloodRoom';
import { IntakeInput, IntakeTextarea } from '../../nurse/components/IntakeField';
import { nurse as c } from '../../nurse/styles/nurseClasses';

const FLAG_OPTIONS = [
  { value: 'normal', label: 'Normal' },
  { value: 'low', label: 'Low' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

function emptyLine(test) {
  return {
    test_id: test.id,
    value: '',
    unit: '',
    flag: 'normal',
    reference_range: '',
  };
}

function activeSample(order) {
  return (order?.samples || []).find((s) => s.status === 'collected' || s.status === 'retained')
    || (order?.samples || []).slice(-1)[0]
    || null;
}

export default function BloodRoomWorkspace({
  order,
  actionLoading,
  setActionLoading,
  onToast,
  onActionError,
  onRefreshOrder,
  onDone,
}) {
  const tests = useMemo(() => (Array.isArray(order?.tests) ? order.tests : []), [order?.tests, order?.id]);
  const sample = activeSample(order);
  const [sampleValid, setSampleValid] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [scanned, setScanned] = useState(order?.status === 'analysing');
  const [resultLines, setResultLines] = useState([]);
  const [notes, setNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    setSampleValid('');
    setRejectReason('');
    setBarcodeInput('');
    setScanned(order?.status === 'analysing');
    setResultLines(tests.map(emptyLine));
    setNotes(order?.clinical_notes || '');
    setFieldErrors({});
  }, [order?.id, tests, order?.status, order?.clinical_notes]);

  const needsCollection = ['pending_collection', 'rejected'].includes(order?.status);
  const needsAnalysis = ['collected', 'analysing'].includes(order?.status);

  async function handleCollect() {
    if (!(await confirmAction({
      title: 'Collect & label?',
      text: 'Draw the specimen according to the doctor’s order and affix the barcode label.',
      confirmButtonText: 'Collect & print label',
    }))) return;
    setActionLoading(true);
    onActionError('');
    try {
      const next = await collectBloodRoomSample(order.id);
      onToast(`Specimen labeled ${next.samples?.slice(-1)[0]?.barcode || ''}`.trim());
      await onRefreshOrder();
    } catch (err) {
      onActionError(err.message || 'Failed to collect sample');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleValidity() {
    if (sampleValid === 'no') {
      if (!rejectReason.trim()) {
        setFieldErrors({ rejectReason: 'Log a rejection reason before re-collecting.' });
        return;
      }
      if (!(await confirmAction({
        title: 'Reject sample?',
        text: 'Rejected → log reason & re-collect sample.',
        confirmButtonText: 'Reject & re-collect',
      }))) return;
      setActionLoading(true);
      onActionError('');
      try {
        await rejectBloodRoomSample(order.id, rejectReason.trim());
        onToast('Sample rejected. Re-collect a new specimen.');
        await onRefreshOrder();
      } catch (err) {
        onActionError(err.message || 'Failed to reject sample');
      } finally {
        setActionLoading(false);
      }
      return;
    }
    setScanned(false);
  }

  async function handleScan() {
    if (!barcodeInput.trim()) {
      setFieldErrors({ barcode: 'Scan or type the tube barcode.' });
      return;
    }
    setActionLoading(true);
    onActionError('');
    try {
      await scanBloodRoomBarcode(order.id, barcodeInput.trim());
      setScanned(true);
      onToast('Barcode matched. Enter assay results.');
      await onRefreshOrder();
    } catch (err) {
      onActionError(err.message || 'Barcode scan failed');
    } finally {
      setActionLoading(false);
    }
  }

  function updateLine(index, key, value) {
    setResultLines((lines) => lines.map((line, i) => (i === index ? { ...line, [key]: value } : line)));
  }

  async function handlePublish() {
    const errs = {};
    resultLines.forEach((line, i) => {
      if (!String(line.value ?? '').trim()) errs[`value-${i}`] = 'Enter result value';
    });
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    if (!(await confirmAction({
      title: 'Publish results?',
      text: 'Confirm and send results back to the doctor. The labeled tube will be held in the retention rack.',
      confirmButtonText: 'Confirm & return to doctor',
    }))) return;

    setActionLoading(true);
    onActionError('');
    try {
      await publishBloodRoomResults(order.id, { results: resultLines, notes: notes.trim() || null });
      onToast('Results published. Patient returned to the doctor.');
      onDone();
    } catch (err) {
      onActionError(err.message || 'Failed to publish results');
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <section className={c.sectionPanel}>
        <h3 className={c.sectionTitle}>Doctor’s order</h3>
        <p className="mt-1 text-sm text-slate-600">
          {order?.clinical_notes || 'No additional clinical notes.'}
        </p>
        <ul className="mt-3 space-y-1 text-sm text-slate-800">
          {tests.map((t) => (
            <li key={t.id}>
              <span className="font-semibold">{t.name}</span>
              <span className="text-slate-500"> · {t.sampleType}</span>
              <span className="ml-2 text-xs text-slate-500">N$ {Number(t.cost || 0).toFixed(1)}</span>
            </li>
          ))}
        </ul>
        {sample?.barcode ? (
          <div className="mt-4 rounded-lg border border-dashed border-rose-300 bg-rose-50 px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-wide text-rose-700">Barcode label</p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-rose-900">{sample.barcode}</p>
            {sample.rejection_reason ? (
              <p className="mt-2 text-sm text-red-700">Rejected: {sample.rejection_reason}</p>
            ) : null}
          </div>
        ) : null}
      </section>

      {needsCollection ? (
        <section className={c.sectionPanel}>
          <h3 className={c.sectionTitle}>2A. Collect &amp; label</h3>
          <p className="mt-1 text-sm text-slate-600">
            Draw blood according to the doctor’s order and print/affix a barcode label onto the specimen tube.
          </p>
          <button
            type="button"
            className={`${c.btnAction} mt-4 bg-rose-700 text-white hover:bg-rose-800`}
            disabled={actionLoading}
            onClick={handleCollect}
          >
            Collect specimen &amp; print barcode
          </button>
        </section>
      ) : null}

      {order?.status === 'collected' && !scanned ? (
        <section className={c.sectionPanel}>
          <h3 className={c.sectionTitle}>Sample valid?</h3>
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${sampleValid === 'yes' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-800'}`}
              onClick={() => setSampleValid('yes')}
            >
              Yes — proceed to testing
            </button>
            <button
              type="button"
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${sampleValid === 'no' ? 'bg-red-600 text-white' : 'bg-red-50 text-red-800'}`}
              onClick={() => setSampleValid('no')}
            >
              No — reject
            </button>
          </div>
          {sampleValid === 'no' ? (
            <div className="mt-4">
              <IntakeTextarea
                id="br-reject"
                label="Rejection reason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className={c.textarea}
                rows={2}
                error={fieldErrors.rejectReason}
              />
            </div>
          ) : null}
          {sampleValid ? (
            <button
              type="button"
              className={`${c.btnAction} mt-4 bg-rose-700 text-white hover:bg-rose-800`}
              disabled={actionLoading}
              onClick={handleValidity}
            >
              {sampleValid === 'no' ? 'Log reason & re-collect' : 'Continue to analysis'}
            </button>
          ) : null}
        </section>
      ) : null}

      {needsAnalysis && (sampleValid === 'yes' || scanned || order?.status === 'analysing') ? (
        <section className={c.sectionPanel}>
          <h3 className={c.sectionTitle}>2B. Instant analysis &amp; confirm</h3>
          <p className="mt-1 text-sm text-slate-600">
            Scan the barcode label, run the assay, enter result values and flags, then confirm/publish back to the doctor.
          </p>
          {!scanned ? (
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <div className="min-w-[220px] flex-1">
                <IntakeInput
                  id="br-scan"
                  label="Scan barcode"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  className={c.input}
                  error={fieldErrors.barcode}
                  placeholder={sample?.barcode || 'BR-…'}
                />
              </div>
              <button type="button" className={`${c.btnAction} bg-rose-700 text-white hover:bg-rose-800 sm:w-auto`} disabled={actionLoading} onClick={handleScan}>
                Scan &amp; match
              </button>
            </div>
          ) : (
            <>
              <div className="mt-4 space-y-3">
                {resultLines.map((line, index) => {
                  const test = tests[index];
                  return (
                    <div key={line.test_id} className="rounded-lg border border-slate-200 p-3">
                      <p className="text-sm font-semibold text-slate-800">{test?.name}</p>
                      <div className="mt-2 grid gap-2 sm:grid-cols-4">
                        <IntakeInput
                          id={`br-val-${index}`}
                          label="Value"
                          value={line.value}
                          onChange={(e) => updateLine(index, 'value', e.target.value)}
                          className={c.input}
                          error={fieldErrors[`value-${index}`]}
                        />
                        <IntakeInput
                          id={`br-unit-${index}`}
                          label="Unit"
                          value={line.unit}
                          onChange={(e) => updateLine(index, 'unit', e.target.value)}
                          className={c.input}
                        />
                        <label className="block text-xs font-bold uppercase tracking-wide text-slate-600">
                          Flag
                          <select
                            className={`${c.select} mt-1`}
                            value={line.flag}
                            onChange={(e) => updateLine(index, 'flag', e.target.value)}
                          >
                            {FLAG_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </label>
                        <IntakeInput
                          id={`br-ref-${index}`}
                          label="Reference"
                          value={line.reference_range}
                          onChange={(e) => updateLine(index, 'reference_range', e.target.value)}
                          className={c.input}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4">
                <IntakeTextarea
                  id="br-notes"
                  label="Notes for the doctor"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={c.textarea}
                  rows={2}
                />
              </div>
              <button
                type="button"
                className={`${c.btnAction} mt-4 bg-rose-700 text-white hover:bg-rose-800`}
                disabled={actionLoading}
                onClick={handlePublish}
              >
                Confirm &amp; send patient back to doctor
              </button>
            </>
          )}
        </section>
      ) : null}

      <p className="text-xs text-slate-500">
        2C. After publish, the labeled tube is held in the retention rack (24–48h). 2D. Dispose from the Retention rack tab once the window ends.
      </p>
    </div>
  );
}
