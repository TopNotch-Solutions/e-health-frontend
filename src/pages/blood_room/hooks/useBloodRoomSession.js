import { getStoredUser } from '../../../api/authSession';

export function useBloodRoomSession() {
  const user = getStoredUser();
  const label =
    [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() || 'Blood Room nurse';
  const initials =
    label
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'BR';

  return { user, nurseLabel: label, initials, userId: user?.id ?? null };
}
