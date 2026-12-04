import { useEffect, useMemo, useState } from 'react';
import { confirmAction } from '../../utils/confirmAction';
import { getBloodRoomOrder, startBloodRoomOrder } from '../../api/bloodRoom';
import ActiveSessionQueueAside from '../../components/queue/ActiveSessionQueueAside';
import QueueEntryCard from '../../components/queue/QueueEntryCard';
import QueueKindSections, {
  bloodRoomQueueKindBadgeClass,
  bloodRoomQueueKindLabel,
} from '../../components/queue/QueueKindSections';
import { layout as c } from '../doctor/styles/doctorLayoutClasses';
import BloodRoomTopbar from './components/BloodRoomTopbar';
import BloodRoomWorkspace from './components/BloodRoomWorkspace';
import BloodRoomRetentionPanel from './components/BloodRoomRetentionPanel';
import { useBloodRoomQueue } from './hooks/useBloodRoomQueue';
import { useBloodRoomSession } from './hooks/useBloodRoomSession';

const KOPANO = 'https://kopanovertex.com/';

function QueueEmptyIcon() {
  return (
    <svg width="72" height="72" viewBox="0 0 24 24" fill="none" aria-hidden className="text-slate-300">
      <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 9h8M8 13h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export default function BloodRoomPage() {
  const { nurseLabel, initials } = useBloodRoomSession();
  const [viewMode, setViewMode] = useState('queue');
  const [queueSearch, setQueueSearch] = useState('');
  const [activeOrderId, setActiveOrderId] = useState(null);
  const [orderDetail, setOrderDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState('');
  const [queueActionError, setQueueActionError] = useState('');
  const [workspaceError, setWorkspaceError] = useState('');

  const { queue, loading, error: queueLoadError, live, refresh } = useBloodRoomQueue({});

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  async function loadDetail(id) {
    setDetailLoading(true);
    setDetailError('');
    try {
      await startBloodRoomOrder(id).catch(() => {});
      const order = await getBloodRoomOrder(id);
      setOrderDetail(order);
    } catch (err) {
      setDetailError(err.message || 'Failed to load Blood Room order');
      setOrderDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }

  useEffect(() => {
    if (!activeOrderId) {
      setOrderDetail(null);
      setDetailError('');
      return undefined;
    }
    loadDetail(activeOrderId);
    return undefined;
  }, [activeOrderId]);

  const filteredQueue = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    if (!q) return queue;
    return queue.filter((row) => (
      row.name.toLowerCase().includes(q)
      || String(row.patientIdLabel).toLowerCase().includes(q)
      || (row.tests || []).some((t) => String(t.name || '').toLowerCase().includes(q))
    ));
  }, [queue, queueSearch]);

  const sessionActive = Boolean(activeOrderId);
  const showWorkspace = sessionActive && orderDetail && !detailLoading && !detailError;
  const activeCard = queue.find((r) => r.id === activeOrderId);

  async function handleOpenRequest(row) {
    setQueueActionError('');
    setWorkspaceError('');
    if (activeOrderId && activeOrderId !== row.id) {
      setQueueActionError('Finish the current patient before opening another.');
      return;
    }
    if (!(await confirmAction({
      title: 'Open Blood Room order?',
      text: `Start collection / laboratory work for ${row.name}?`,
      icon: 'question',
      confirmButtonText: 'Open order',
    }))) return;
    setActiveOrderId(row.id);
  }

  async function handleReturnToQueue() {
    if (!(await confirmAction({
      title: 'Return to queue?',
      text: 'Return this patient to the Blood Room queue?',
      confirmButtonText: 'Return',
    }))) return;
    setActiveOrderId(null);
    setOrderDetail(null);
    refresh();
  }

  function renderBadge(row) {
    const kind = (
      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${bloodRoomQueueKindBadgeClass(row.queueKind)}`}>
        {bloodRoomQueueKindLabel(row.queueKind)}
      </span>
    );
    if (row.isEmergency) {
      return (
        <span className="flex flex-wrap items-center gap-1">
          {kind}
          <span className={c.badgeEmergency}>Emergency</span>
        </span>
      );
    }
    return kind;
  }

  return (
    <div className={c.page}>
      <BloodRoomTopbar
        nurseLabel={nurseLabel}
        initials={initials}
        live={live}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />
      {toast ? <div className={c.toast} role="status">{toast}</div> : null}

      <div className={c.body}>
        {viewMode === 'retention' ? (
          <BloodRoomRetentionPanel />
        ) : (
          <>
            <aside className={c.queueAside} aria-label="Blood Room queue">
              <h2 className={c.queueTitle}>Blood Room queue</h2>
              {sessionActive ? (
                <p className={c.queueSub}>One patient at a time</p>
              ) : (
                <p className={c.queueSub}>
                  <span className={c.queueCount}>{queue.length}</span> patient{queue.length === 1 ? '' : 's'}
                </p>
              )}

              {sessionActive ? (
                <ActiveSessionQueueAside
                  classes={c}
                  badge="In progress"
                  title="Active Blood Room order"
                  message="Collect, validate, analyse, then return the patient to the doctor."
                  patientName={activeCard?.name || orderDetail?.visit?.patient?.first_name || 'Patient'}
                  patientMeta={activeCard?.sexAge}
                  patientIdLabel={activeCard?.patientIdLabel}
                />
              ) : (
                <>
                  <div className={c.searchWrap}>
                    <label htmlFor="br-queue-search" className="sr-only">Search queue</label>
                    <input
                      id="br-queue-search"
                      type="search"
                      className={c.searchInput}
                      placeholder="Search by name or test…"
                      value={queueSearch}
                      onChange={(e) => setQueueSearch(e.target.value)}
                      autoComplete="off"
                    />
                  </div>
                  {queueLoadError ? <p className={`${c.hint} text-red-600`} role="alert">{queueLoadError}</p> : null}
                  {queueActionError ? <p className={`${c.hint} mt-1 text-red-600`} role="alert">{queueActionError}</p> : null}
                  <div className={c.queueList}>
                    {loading ? (
                      <p className={c.hint}>Loading queue…</p>
                    ) : filteredQueue.length === 0 ? (
                      <p className={c.hint}>
                        {queueSearch.trim() ? 'No patients match your search.' : 'No patients in the Blood Room queue.'}
                      </p>
                    ) : (
                      <QueueKindSections
                        list={filteredQueue}
                        classes={c}
                        variant="blood_room"
                        emptyRouted="No routed collection patients."
                        emptyResults="No patients awaiting lab analysis."
                        renderCard={(row) => (
                          <QueueEntryCard
                            key={row.id}
                            classes={c}
                            name={row.name}
                            meta={row.sexAge}
                            idLabel={row.patientIdLabel}
                            subtitle={(row.tests || []).map((t) => t.name).slice(0, 2).join(', ')}
                            badge={renderBadge(row)}
                            active={row.id === activeOrderId}
                            emergency={row.isEmergency}
                            onClick={() => handleOpenRequest(row)}
                            openLabel="Open Blood Room order"
                          />
                        )}
                      />
                    )}
                  </div>
                </>
              )}
            </aside>

            <div className={c.main}>
              {!sessionActive ? (
                <div className={c.idle} role="region" aria-label="Blood Room workspace">
                  <QueueEmptyIcon />
                  <h3 className={c.idleTitle}>No patient selected</h3>
                  <p className={c.idleText}>
                    Routed patients need collection and labeling. Lab-results patients need assay entry and confirmation.
                  </p>
                </div>
              ) : (
                <div className={c.workspace}>
                  <div className={`${c.banner} shrink-0`}>
                    <div>
                      <span className={c.bannerLabel}>Active patient</span>
                      <strong className={c.bannerValue}>{activeCard?.name || 'Patient'}</strong>
                    </div>
                    <div>
                      <span className={c.bannerLabel}>Queue</span>
                      <strong className={c.bannerValue}>{bloodRoomQueueKindLabel(activeCard?.queueKind)}</strong>
                    </div>
                    <button type="button" className={c.btnSecondary} onClick={handleReturnToQueue} disabled={actionLoading}>
                      Return to queue
                    </button>
                  </div>
                  <div className={c.formScroll}>
                    {detailLoading ? <p className={c.hint}>Loading order…</p> : null}
                    {detailError ? <p className={c.submitError} role="alert">{detailError}</p> : null}
                    {showWorkspace ? (
                      <BloodRoomWorkspace
                        order={orderDetail}
                        actionLoading={actionLoading}
                        setActionLoading={setActionLoading}
                        onToast={setToast}
                        onActionError={setWorkspaceError}
                        onRefreshOrder={() => loadDetail(activeOrderId)}
                        onDone={() => {
                          setActiveOrderId(null);
                          setOrderDetail(null);
                          refresh();
                        }}
                      />
                    ) : null}
                    {workspaceError ? <p className={c.submitError} role="alert">{workspaceError}</p> : null}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <footer className={c.footer}>
        Health Management System | A digital solution by{' '}
        <a href={KOPANO} target="_blank" rel="noopener noreferrer" className={c.footerLink}>
          Kopano-Vertex
        </a>{' '}
        | Blood Room
      </footer>
    </div>
  );
}
