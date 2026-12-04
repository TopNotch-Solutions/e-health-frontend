/* topbar-signout-v2 */
import { topbar } from '../../doctor/styles/doctorLayoutClasses';
import TopbarSignOutButton from '../../../components/TopbarSignOutButton';
import AppBrand from '../../../components/brand/AppBrand';

export default function BloodRoomTopbar({ nurseLabel, initials, live, viewMode, onViewModeChange }) {
  return (
    <header className={`${topbar.root} shrink-0`}>
      <div className="flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-2">
        <AppBrand className={topbar.brand} />
        <span className="text-sm font-medium text-slate-500">Blood Room · Collection &amp; laboratory</span>
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:gap-4">
        <div className="flex w-full rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold sm:w-auto">
          <button
            type="button"
            className={`min-h-11 flex-1 rounded-md px-3 py-1.5 sm:min-h-0 sm:flex-none ${viewMode === 'queue' ? 'bg-rose-700 text-white' : 'text-slate-600'}`}
            onClick={() => onViewModeChange('queue')}
          >
            Queue
          </button>
          <button
            type="button"
            className={`min-h-11 flex-1 rounded-md px-3 py-1.5 sm:min-h-0 sm:flex-none ${viewMode === 'retention' ? 'bg-rose-700 text-white' : 'text-slate-600'}`}
            onClick={() => onViewModeChange('retention')}
          >
            Retention rack
          </button>
        </div>
        <span
          className="hidden items-center gap-1.5 text-xs font-medium text-slate-500 sm:inline-flex"
          title={live ? 'Queue updates in real time' : 'Connecting to live queue…'}
        >
          <span className={live ? 'h-2 w-2 rounded-full bg-emerald-500' : 'h-2 w-2 rounded-full bg-amber-400'} />
          {live ? 'Live' : 'Connecting…'}
        </span>
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-700 text-xs font-bold text-white">
            {initials}
          </span>
          <span className="max-w-[160px] truncate text-sm font-semibold text-slate-700 sm:max-w-none">
            {nurseLabel}
          </span>
        </div>
        <TopbarSignOutButton moduleLabel="Blood Room" className={topbar.signOut} />
      </div>
    </header>
  );
}
