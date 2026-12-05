import { useState } from 'react';
import FingerprintCapture from '../../../components/fingerprint/FingerprintCapture';
import { admin as c } from '../styles/adminClasses';

export default function EnrollFingerprintModal({
  open,
  employee,
  onClose,
  onSubmit,
  submitting,
}) {
  const [fingerprint, setFingerprint] = useState(null);

  if (!open || !employee) return null;

  const name = [employee.first_name, employee.last_name].filter(Boolean).join(' ').trim()
    || employee.email;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fingerprint?.template) return;
    await onSubmit({
      fingerprint_template: fingerprint.template,
      fingerprint_quality: fingerprint.quality,
    });
  };

  return (
    <div className={c.modalBackdrop} role="presentation" onClick={onClose}>
      <div
        className={c.modal}
        role="dialog"
        aria-labelledby="enroll-fingerprint-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="enroll-fingerprint-title" className={c.modalTitle}>
          Enroll fingerprint
        </h2>
        <p className={c.modalSub}>
          Capture a fingerprint for {name} on the Hikvision DS-K1F820-F. Staff and system
          administrators can then sign in without typing a password.
        </p>
        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          <FingerprintCapture
            mode="enroll"
            onCaptured={setFingerprint}
            disabled={submitting}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className={c.btnSecondary} onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button
              type="submit"
              className={c.btnPrimary}
              disabled={submitting || !fingerprint?.template}
            >
              {submitting ? 'Saving…' : 'Save fingerprint'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
