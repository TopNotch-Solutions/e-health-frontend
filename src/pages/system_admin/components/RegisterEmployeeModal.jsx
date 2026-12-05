import { useEffect, useMemo, useState } from 'react';
import { getAdminRoles } from '../../../api/admin';
import { getApiBase } from '../../../api/client';
import FingerprintCapture from '../../../components/fingerprint/FingerprintCapture';
import { validateNamibiaMobile } from '../../../utils/namibiaPhone';
import { admin as c, facilityTypeLabel, isOperationalFacility } from '../styles/adminClasses';

const EMPTY = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  role_id: '',
  facility_id: '',
};

export default function RegisterEmployeeModal({
  open,
  onClose,
  onSubmit,
  submitting,
  facilities,
}) {
  const [form, setForm] = useState(EMPTY);
  const [roles, setRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(false);
  const [rolesError, setRolesError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [fingerprint, setFingerprint] = useState(null);
  const [skipFingerprint, setSkipFingerprint] = useState(false);

  const selectedFacility = useMemo(
    () => facilities.find((f) => f.id === form.facility_id),
    [facilities, form.facility_id]
  );
  const isClinic = selectedFacility?.type === 'clinic';
  const isHospital = selectedFacility?.type === 'hospital' || selectedFacility?.type === 'health_center';

  const groupedRoles = useMemo(() => {
    const maternity = roles.filter((r) => r.name?.startsWith('maternity_'));
    const general = roles.filter((r) => !r.name?.startsWith('maternity_'));
    return { maternity, general };
  }, [roles]);

  useEffect(() => {
    if (open) {
      setForm(EMPTY);
      setPhoneError('');
      setFingerprint(null);
      setSkipFingerprint(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    let cancelled = false;
    const loadRoles = async () => {
      setRolesLoading(true);
      setRolesError('');
      try {
        const params = form.facility_id
          ? { facility_id: form.facility_id }
          : {};
        const list = await getAdminRoles(params);
        if (!cancelled) {
          setRoles(list || []);
          if (form.facility_id && isHospital) {
            const hasMaternity = (list || []).some((r) => r.name?.startsWith('maternity_'));
            if (!hasMaternity) {
              setRolesError(
                `Maternity roles are missing from the API (${getApiBase()}). `
                + 'Use a local backend with the latest code, or deploy the updated backend to production.'
              );
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setRoles([]);
          setRolesError(err.message || 'Could not load roles for this facility');
        }
      } finally {
        if (!cancelled) setRolesLoading(false);
      }
    };

    loadRoles();
    return () => { cancelled = true; };
  }, [open, form.facility_id, isHospital]);

  if (!open) return null;

  const set = (key) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    if (key === 'phone') setPhoneError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const phoneMsg = validateNamibiaMobile(form.phone, { label: 'staff phone number' });
    if (phoneMsg) {
      setPhoneError(phoneMsg);
      return;
    }
    await onSubmit({
      ...form,
      phone: form.phone.trim(),
      role_id: parseInt(form.role_id, 10),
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
        aria-labelledby="register-employee-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="register-employee-title" className={c.modalTitle}>
          Register new employee
        </h2>
        <p className={c.modalSub}>
          {isClinic
            ? 'A strong 12-character password is generated and sent by SMS to the staff phone number (clinic roles only at clinic facilities). Maternity roles are hospital-only.'
            : isHospital
              ? 'A strong 12-character password is generated and sent by SMS to the staff phone number. Hospital and maternity roles are available here.'
              : 'Select a facility first. A strong 12-character password will be generated and sent by SMS to the staff phone number.'}
        </p>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={c.label} htmlFor="emp-first">
                First name
              </label>
              <input id="emp-first" className={c.input} value={form.first_name} onChange={set('first_name')} required />
            </div>
            <div>
              <label className={c.label} htmlFor="emp-last">
                Last name
              </label>
              <input id="emp-last" className={c.input} value={form.last_name} onChange={set('last_name')} required />
            </div>
          </div>
          <div>
            <label className={c.label} htmlFor="emp-email">
              Email
            </label>
            <input id="emp-email" type="email" className={c.input} value={form.email} onChange={set('email')} required />
          </div>
          <div>
            <label className={c.label} htmlFor="emp-phone">
              Phone number
            </label>
            <input
              id="emp-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              className={c.input}
              value={form.phone}
              onChange={set('phone')}
              placeholder="0812345678 or +264812345678"
              required
              aria-invalid={phoneError ? 'true' : 'false'}
              aria-describedby={phoneError ? 'emp-phone-error' : 'emp-phone-hint'}
            />
            {phoneError ? (
              <p id="emp-phone-error" className="mt-2 text-sm font-medium text-red-700" role="alert">
                {phoneError}
              </p>
            ) : (
              <p id="emp-phone-hint" className="mt-2 text-sm text-slate-500">
                Namibian mobile: 10 digits starting with 0, or +264… (prefixes include 81 and 85). Login details are sent by SMS.
              </p>
            )}
          </div>
          <div>
            <label className={c.label} htmlFor="emp-facility">
              Assigned facility
            </label>
            <select
              id="emp-facility"
              className={c.input}
              value={form.facility_id}
              onChange={set('facility_id')}
              required
            >
              <option value="">Select facility…</option>
              {facilities.filter(isOperationalFacility).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({facilityTypeLabel(f.type)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={c.label} htmlFor="emp-role">
              {isClinic ? 'Clinic role' : 'Role'}
            </label>
            <select
              id="emp-role"
              className={c.input}
              value={form.role_id}
              onChange={set('role_id')}
              required
              disabled={!form.facility_id || rolesLoading}
            >
              <option value="">
                {!form.facility_id
                  ? 'Select a facility first…'
                  : rolesLoading
                    ? 'Loading roles…'
                    : 'Select role…'}
              </option>
              {groupedRoles.maternity.length > 0 ? (
                <optgroup label="Maternity">
                  {groupedRoles.maternity.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.display_name || r.name}
                    </option>
                  ))}
                </optgroup>
              ) : null}
              {groupedRoles.general.length > 0 ? (
                <optgroup label={isClinic ? 'Clinic roles' : 'Hospital roles'}>
                  {groupedRoles.general.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.display_name || r.name}
                    </option>
                  ))}
                </optgroup>
              ) : null}
              {!rolesLoading && form.facility_id && roles.length === 0 ? (
                <option value="" disabled>No roles available for this facility</option>
              ) : null}
            </select>
            {rolesError ? (
              <p className="mt-2 text-sm font-medium text-amber-800" role="alert">{rolesError}</p>
            ) : null}
          </div>
          <div>
            <p className={c.label}>Staff fingerprint</p>
            <p className="mb-2 text-sm text-slate-500">
              Enroll a finger on the Hikvision DS-K1F820-F so this employee can sign in by fingerprint.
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
              disabled={submitting || rolesLoading || (!fingerprint && !skipFingerprint)}
            >
              {submitting ? 'Registering…' : 'Register employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
