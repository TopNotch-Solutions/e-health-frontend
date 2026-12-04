import { useCallback, useEffect, useRef, useState } from 'react';
import { getBloodRoomQueue } from '../../../api/bloodRoom';
import { getSocket } from '../../../api/socket';
import { sortQueueEmergencyFirst } from '../../../utils/queueDisplay';
import { patientDisplayName, formatSexAge, formatPatientId } from '../../nurse/nurseQueueUtils';

const ACTIVE = new Set(['pending_collection', 'rejected', 'collected', 'analysing']);
const DEPT = 'blood_room';

function mapOrder(order) {
  const patient = order?.visit?.patient;
  return {
    id: order.id,
    visitId: order.visit_id,
    status: order.status,
    queueKind: order.queue_kind === 'lab_results' || ['collected', 'analysing'].includes(order.status)
      ? 'lab_results'
      : 'routed',
    isEmergency: Boolean(order.is_emergency),
    tests: Array.isArray(order.tests) ? order.tests : [],
    clinicalNotes: order.clinical_notes,
    requestedBy: order.requestedBy,
    patient,
    name: patientDisplayName(patient),
    sexAge: formatSexAge(patient),
    patientIdLabel: formatPatientId(patient),
    raw: order,
  };
}

export function useBloodRoomQueue({ onQueueSynced } = {}) {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [live, setLive] = useState(false);
  const onSyncedRef = useRef(onQueueSynced);
  onSyncedRef.current = onQueueSynced;

  const applyRows = useCallback((rows) => {
    const list = (Array.isArray(rows) ? rows : [])
      .filter((r) => ACTIVE.has(r.status))
      .map(mapOrder);
    const sorted = sortQueueEmergencyFirst(list);
    setQueue(sorted);
    onSyncedRef.current?.(sorted);
    return sorted;
  }, []);

  const loadQueueHttp = useCallback(async () => {
    setError('');
    try {
      const rows = await getBloodRoomQueue();
      return applyRows(rows);
    } catch (err) {
      setError(err.message || 'Failed to load Blood Room queue');
      setQueue([]);
      return [];
    }
  }, [applyRows]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await loadQueueHttp();
      if (!cancelled) setLoading(false);
    })();

    const socket = getSocket();
    if (!socket) {
      setError((prev) => prev || 'Sign in required for live queue updates.');
      return () => {
        cancelled = true;
      };
    }

    const bumpQueue = () => {
      loadQueueHttp().finally(() => setLoading(false));
    };
    const onConnect = () => {
      setLive(true);
      socket.emit('queue:join_department', DEPT);
      bumpQueue();
    };
    const onDisconnect = () => setLive(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('queue:new_patient', bumpQueue);
    socket.on('queue:refresh', (payload) => {
      if (!payload?.department || payload.department === DEPT) bumpQueue();
    });
    if (socket.connected) onConnect();

    return () => {
      cancelled = true;
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('queue:new_patient', bumpQueue);
      socket.off('queue:refresh', bumpQueue);
    };
  }, [loadQueueHttp]);

  const refresh = useCallback(async () => {
    await loadQueueHttp();
  }, [loadQueueHttp]);

  return { queue, loading, error, live, refresh };
}
