import { getStoredUser } from '../../api/authSession';
import { layout as c } from '../doctor/styles/doctorLayoutClasses';
import KitchenMealBoard from '../kitchen/components/KitchenMealBoard';
import KitchenTopbar from '../kitchen/components/KitchenTopbar';
import { useKitchenMeals } from '../kitchen/hooks/useKitchenMeals';

const KOPANO = 'https://kopanovertex.com/';

export default function KitchenManagerPage() {
  const user = getStoredUser();
  const label =
    [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() || 'Kitchen manager';
  const initials =
    label
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'KM';

  const { mealData, stats, loading, error, live, refresh } = useKitchenMeals();

  return (
    <div className={c.page}>
      <KitchenTopbar
        staffLabel={label}
        initials={initials}
        live={live}
        moduleTag="Kitchen manager · Operations"
      />
      <main className={`${c.main} !max-w-none`}>
        <div className="js-clinical-workspace flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
          <header className="mb-4">
            <h1 className="text-xl font-bold text-slate-900">Today&apos;s meal board</h1>
            <p className="mt-1 text-sm text-slate-600">
              Inpatient diets prescribed today — track preparation and delivery by ward, room, and bed.
            </p>
          </header>
          <KitchenMealBoard
            mealData={mealData}
            stats={stats}
            loading={loading}
            error={error}
            onRefresh={refresh}
          />
        </div>
      </main>
      <footer className={c.footer}>
        Health Management System | A digital solution by{' '}
        <a href={KOPANO} target="_blank" rel="noopener noreferrer" className={c.footerLink}>
          Kopano-Vertex
        </a>{' '}
        | Kitchen manager
      </footer>
    </div>
  );
}
