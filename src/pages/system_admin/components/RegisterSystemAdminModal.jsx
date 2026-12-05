import { useEffect, useState } from 'react';
import FingerprintCapture from '../../../components/fingerprint/FingerprintCapture';
import { admin as c } from '../styles/adminClasses';

const EMPTY = {
  first_name: '',
  last_name: '',
  email: '',
};

export default function RegisterSystemAdminModal({
  open,
  onClose,
  onSubmit,
  submitting,
}) {
  const [form, setForm] = useState(EMPTY);
  const [fingerprint, setFingerprint] = useState(null);
  const [skipFingerprint, setSkipFingerprint] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(EMPTY);
      setFingerprint(null);
      setSkipFingerprint(false);
    }
  }, [open]);

  if (!open) return null;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSubmit({
      ...form,
      ...(fingerprint
        ? {
          fingerprint_template: fingerprint.template,
          fingerprint_quality: fingerprint.quality,
        }
        : {}),
    });
  };

  return (
    <div className={c.modalBackdrop} role="presentation" onClick={onClose}>
      <div
        className={c.modalLg}
        role="dialog"
        aria-labelledby="register-admin-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="register-admin-title" className={c.modalTitle}>
          Add system administrator
        </h2>
        <p className={c.modalSub}>
          National administrators manage every state hospital and clinic on the network — onboarding
          staff, creating facilities, and transfers. The initial password is Demo123! for all accounts.
          Enroll a fingerprint so they can also sign in on the DS-K1F820-F. Accounts can only be
          inactivated, not deleted.
        </p>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={c.label} htmlFor="admin-first">
                First name
              </label>
              <input id="admin-first" className={c.input} value={form.first_name} onChange={set('first_name')} required />
            </div>
            <div>
              <label className={c.label} htmlFor="admin-last">
                Last name
              </label>
              <input id="admin-last" className={c.input} value={form.last_name} onChange={set('last_name')} required />
            </div>
          </div>
          <div>
            <label className={c.label} htmlFor="admin-email">
              Email
            </label>
            <input id="admin-email" type="email" className={c.input} value={form.email} onChange={set('email')} required />
          </div>
          <div>
            <p className={c.label}>Administrator fingerprint</p>
            <p className="mb-2 text-sm text-slate-500">
              Enroll a finger on the Hikvision DS-K1F820-F so this administrator can sign in by fingerprint.
            </p>
            <FingerprintCapture
              mode="enroll"
              onCaptured={setFingerprint}
              disabled={submitting || skipFingerprint}
            />
            <label className="mt-3 flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={skipFingerprint}
                onChange={(e) => {
                  setSkipFingerprint(e.target.checked);
                  if (e.target.checked) setFingerprint(null);
                }}
              />
              Register without fingerprint for now
            </label>
            {!fingerprint && !skipFingerprint ? (
              <p className="mt-2 text-sm font-medium text-amber-800">
                Scan a fingerprint or choose to register without one.
              </p>
            ) : null}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className={c.btnSecondary} onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button
              type="submit"
              className={c.btnPrimary}
              disabled={submitting || (!fingerprint && !skipFingerprint)}
            >
              {submitting ? 'Creating…' : 'Add administrator'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
