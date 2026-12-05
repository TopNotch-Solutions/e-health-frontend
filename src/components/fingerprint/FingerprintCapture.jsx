import { useEffect, useRef, useState } from 'react';
import { captureFingerprint, getFingerprintAgentStatus } from '../../api/fingerprint';

const SCAN_HINTS = {
  capture: 'Place the same enrolled finger firmly in the centre of the scanner.',
  enroll:
    'Place the finger in the centre of the scanner. Lift and rest the same finger three times when the light prompts you.',
};

export default function FingerprintCapture({
  mode = 'capture',
  onCaptured,
  disabled = false,
  autoStart = false,
  className = '',
}) {
  const [agent, setAgent] = useState(null);
  const [agentError, setAgentError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [phase, setPhase] = useState('idle'); // idle | waiting | matching | done
  const [scanError, setScanError] = useState('');
  const [captured, setCaptured] = useState(null);
  const onCapturedRef = useRef(onCaptured);
  const disabledRef = useRef(disabled);

  useEffect(() => {
    onCapturedRef.current = onCaptured;
  }, [onCaptured]);

  useEffect(() => {
    disabledRef.current = disabled;
  }, [disabled]);

  useEffect(() => {
    let cancelled = false;
    getFingerprintAgentStatus()
      .then((status) => {
        if (!cancelled) {
          setAgent(status);
          setAgentError('');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAgent(null);
          setAgentError(
            'Fingerprint agent is not running on this PC. Start it with npm run fingerprint-agent in the backend folder, then plug in the DS-K1F820-F.'
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function runCapture() {
    setScanError('');
    setScanning(true);
    setPhase('waiting');
    let gotTemplate = false;
    try {
      const result = await captureFingerprint({ mode });
      gotTemplate = true;
      setCaptured(result);
      setPhase('matching');
      await onCapturedRef.current?.(result);
      setPhase('done');
      return result;
    } catch (err) {
      if (!gotTemplate) setCaptured(null);
      setScanError(
        err.name === 'AbortError'
          ? 'Scan timed out. Keep the finger still on the DS-K1F820-F and try again.'
          : gotTemplate
            ? (err.message || 'Fingerprint was not recognised. Use the same finger that was enrolled, or re-enroll in admin.')
            : (err.message || 'Fingerprint capture failed')
      );
      setPhase('idle');
      throw err;
    } finally {
      setScanning(false);
    }
  }

  useEffect(() => {
    if (!autoStart) return undefined;

    const agentReady = Boolean(agent?.available || agent?.mock);
    if (!agentReady || disabled) return undefined;

    let cancelled = false;
    let timer = null;

    async function listen() {
      while (!cancelled) {
        if (disabledRef.current) {
          await new Promise((resolve) => {
            timer = setTimeout(resolve, 400);
          });
          continue;
        }
        try {
          await runCapture();
          if (cancelled) return;
          // Brief pause so a failed login can show, then listen again.
          await new Promise((resolve) => {
            timer = setTimeout(resolve, 800);
          });
          if (!cancelled) setCaptured(null);
        } catch {
          if (cancelled) return;
          await new Promise((resolve) => {
            timer = setTimeout(resolve, 600);
          });
        }
      }
    }

    listen();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runCapture uses latest refs
  }, [autoStart, agent, disabled, mode]);

  const agentReady = Boolean(agent?.available || agent?.mock);

  return (
    <div className={className}>
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-start gap-3">
          <div
            className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              captured ? 'bg-emerald-100 text-emerald-700' : 'bg-teal-100 text-teal-800'
            }`}
            aria-hidden
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 11a3 3 0 0 0-3 3v6" />
              <path d="M12 8a6 6 0 0 0-6 6v3" />
              <path d="M12 5a9 9 0 0 0-9 9" />
              <path d="M12 11a3 3 0 0 1 3 3v6" />
              <path d="M12 8a6 6 0 0 1 6 6v3" />
              <path d="M12 21v-4" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900">
              Hikvision DS-K1F820-F
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {SCAN_HINTS[mode] || SCAN_HINTS.capture}
            </p>
            {agentReady ? (
              <p className="mt-2 text-xs font-medium text-emerald-800">
                Scanner ready{agent?.mock ? ' (mock driver)' : agent?.device ? ` · ${agent.device}` : ''}.
              </p>
            ) : (
              <p className="mt-2 text-xs font-medium text-amber-800" role="status">
                {agentError
                  || 'Start the fingerprint agent on this Windows PC (`npm run fingerprint-agent` in the backend folder) and plug in the DS-K1F820-F.'}
              </p>
            )}
            {autoStart && agentReady && !captured && !scanError ? (
              <p className="mt-2 text-sm font-medium text-teal-800" role="status">
                {scanning || phase === 'waiting'
                  ? (mode === 'enroll' ? 'Waiting for finger (3 scans)…' : 'Waiting for finger…')
                  : 'Listening for fingerprint…'}
              </p>
            ) : null}
            {captured ? (
              <p className="mt-2 text-sm font-medium text-emerald-800" role="status">
                Fingerprint captured{captured.quality != null ? ` · quality ${captured.quality}/100` : ''}.
                {autoStart && phase === 'matching' ? ' Matching and signing you in…' : ''}
                {autoStart && phase === 'done' ? ' Signed in.' : ''}
              </p>
            ) : null}
            {scanError ? (
              <p className="mt-2 text-sm font-medium text-red-700" role="alert">
                {scanError}
                {autoStart ? ' Listening again…' : ''}
              </p>
            ) : null}
            {!autoStart ? (
              <button
                type="button"
                className="mt-3 inline-flex min-h-[2.25rem] items-center justify-center rounded-lg bg-teal-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                onClick={() => {
                  runCapture().catch(() => {});
                }}
                disabled={disabled || scanning}
              >
                {scanning
                  ? (mode === 'enroll' ? 'Waiting for finger (3 scans)…' : 'Waiting for finger…')
                  : captured
                    ? 'Scan again'
                    : (mode === 'enroll' ? 'Enroll fingerprint' : 'Scan fingerprint')}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
