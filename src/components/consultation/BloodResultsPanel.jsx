import { useEffect, useState } from 'react';
import { getBloodRoomOrdersByVisit } from '../../api/bloodRoom';
import { nurse as c } from '../../pages/nurse/styles/nurseClasses';

function isAbnormal(flag) {
  return ['low', 'high', 'critical'].includes(String(flag || '').toLowerCase());
}

function flagLabel(flag) {
  const f = String(flag || 'normal').toLowerCase();
  if (f === 'high') return 'Abnormal — High';
  if (f === 'low') return 'Abnormal — Low';
  if (f === 'critical') return 'Critical';
  return 'Normal';
}

function staffName(user) {
  if (!user) return 'Blood Room Nurse';
  const name = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();
  return name || 'Blood Room Nurse';
}

function staffInitials(user) {
  const name = staffName(user);
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0] || 'BN').slice(0, 2).toUpperCase();
}

function activeBarcode(order) {
  const samples = Array.isArray(order?.samples) ? order.samples : [];
  const retained = samples.find((s) => s.status === 'retained');
  const collected = samples.find((s) => s.status === 'collected');
  return retained?.barcode || collected?.barcode || samples.slice(-1)[0]?.barcode || null;
}

function WarningIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden className="shrink-0">
      <path d="M12 2L1 21h22L12 2zm0 4.5l7.5 13h-15L12 6.5zM11 10v4h2v-4h-2zm0 6v2h2v-2h-2z" />
    </svg>
  );
}

export default function BloodResultsPanel({ visitId, highlight = false }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visitId) {
      setOrders([]);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    getBloodRoomOrdersByVisit(visitId)
      .then((rows) => {
        if (!cancelled) setOrders(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (!cancelled) setOrders([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visitId]);

  const completed = orders.filter((o) => o.status === 'completed' && Array.isArray(o.results) && o.results.length);
  if (!visitId || (!loading && completed.length === 0)) return null;

  return (
    <section
      className={[
        c.sectionPanel,
        highlight ? 'border-emerald-300 bg-emerald-50/50 shadow-sm' : '',
      ].filter(Boolean).join(' ')}
      aria-labelledby="confirmed-blood-room-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 id="confirmed-blood-room-heading" className={c.sectionTitle}>
            Confirmed Blood Room Lab Results
          </h3>
          {highlight ? (
            <p className="mt-1 text-sm text-emerald-800">
              Patient returned from Blood Room — review confirmed results before continuing.
            </p>
          ) : null}
        </div>
        <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
          Confirmed
        </span>
      </div>

      {loading ? <p className={`${c.hint} mt-2`}>Loading results…</p> : null}

      {completed.map((order) => {
        const barcode = activeBarcode(order);
        const verifier = order.results?.[0]?.enteredBy;
        const testNames = [...new Set(order.results.map((r) => r.test_name).filter(Boolean))];
        return (
          <div
            key={order.id}
            className="mt-4 overflow-hidden rounded-xl border border-emerald-200 bg-white"
          >
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-emerald-100 bg-emerald-50/80 px-4 py-3 text-sm">
              {barcode ? (
                <p>
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Barcode</span>
                  {' '}
                  <span className="font-mono font-semibold tracking-wide text-slate-900">{barcode}</span>
                </p>
              ) : null}
              <p>
                <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Test</span>
                {' '}
                <span className="font-semibold text-slate-900">{testNames.join(', ') || 'Laboratory panel'}</span>
              </p>
            </div>

            <ul className="divide-y divide-slate-100">
              {order.results.map((row) => {
                const abnormal = isAbnormal(row.flag);
                return (
                  <li
                    key={row.id}
                    className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 ${
                      abnormal ? 'bg-amber-50' : 'bg-white'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{row.test_name}</p>
                      <p className={`mt-0.5 text-base font-bold ${abnormal ? 'text-amber-900' : 'text-slate-800'}`}>
                        {row.value}{row.unit ? ` ${row.unit}` : ''}
                      </p>
                      {row.reference_range ? (
                        <p className="text-xs text-slate-500">Ref: {row.reference_range}</p>
                      ) : null}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                        abnormal
                          ? 'bg-amber-200 text-amber-950'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {abnormal ? <WarningIcon /> : null}
                      ({flagLabel(row.flag)})
                    </span>
                  </li>
                );
              })}
            </ul>

            {order.results.some((r) => r.notes) ? (
              <div className="border-t border-slate-100 px-4 py-3 text-sm text-slate-700">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Notes for the doctor</p>
                <p className="mt-1 whitespace-pre-wrap">
                  {order.results.map((r) => r.notes).find(Boolean)}
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
              <p>
                Verified by:{' '}
                <span className="font-semibold text-slate-800">
                  {staffInitials(verifier)} — {staffName(verifier)}
                </span>
              </p>
              <p>
                {order.completed_at
                  ? new Date(order.completed_at).toLocaleString()
                  : 'Confirmed'}
              </p>
            </div>
          </div>
        );
      })}
    </section>
  );
}
