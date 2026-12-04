export function splitByQueueKind(list) {
  const routed = [];
  const labResults = [];
  for (const row of list || []) {
    if (row.queueKind === 'lab_results') labResults.push(row);
    else routed.push(row);
  }
  return { routed, labResults };
}

/** Doctor consultation queues after Blood Room return. */
export function queueKindBadgeClass(kind) {
  return kind === 'lab_results'
    ? 'bg-emerald-100 text-emerald-800'
    : 'bg-slate-200 text-slate-700';
}

export function queueKindLabel(kind) {
  return kind === 'lab_results' ? 'Lab Results Ready' : 'Routine';
}

/** Blood Room middle-swimlane queues. */
export function bloodRoomQueueKindBadgeClass(kind) {
  return kind === 'lab_results'
    ? 'bg-violet-100 text-violet-800'
    : 'bg-sky-100 text-sky-800';
}

export function bloodRoomQueueKindLabel(kind) {
  return kind === 'lab_results' ? 'Lab analysis' : 'Routed';
}

export default function QueueKindSections({
  list,
  classes: c,
  renderCard,
  variant = 'doctor',
  emptyRouted,
  emptyResults,
}) {
  const { routed, labResults } = splitByQueueKind(list);
  const isDoctor = variant !== 'blood_room';
  const resultsTitle = isDoctor ? 'Lab Results Ready' : 'Lab analysis';
  const routedTitle = isDoctor ? 'Routine' : 'Routed patients';
  const resultsEmpty = emptyResults
    || (isDoctor ? 'No patients with lab results ready.' : 'No patients awaiting lab analysis.');
  const routedEmpty = emptyRouted
    || (isDoctor ? 'No routine consultation patients.' : 'No routed collection patients.');

  return (
    <>
      <section className="mb-4">
        <h3 className={`mb-2 text-[11px] font-bold uppercase tracking-wide ${isDoctor ? 'text-emerald-700' : 'text-violet-700'}`}>
          {resultsTitle}
          <span className="ml-1 font-semibold text-slate-500">({labResults.length})</span>
        </h3>
        {labResults.length === 0 ? (
          <p className={c.hint}>{resultsEmpty}</p>
        ) : (
          labResults.map((row) => renderCard(row))
        )}
      </section>
      <section>
        <h3 className={`mb-2 text-[11px] font-bold uppercase tracking-wide ${isDoctor ? 'text-slate-600' : 'text-sky-700'}`}>
          {routedTitle}
          <span className="ml-1 font-semibold text-slate-500">({routed.length})</span>
        </h3>
        {routed.length === 0 ? (
          <p className={c.hint}>{routedEmpty}</p>
        ) : (
          routed.map((row) => renderCard(row))
        )}
      </section>
    </>
  );
}
