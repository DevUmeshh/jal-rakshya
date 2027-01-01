import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FiBookmark, FiNavigation, FiX } from 'react-icons/fi';
import { api } from '../lib/api';
import { clearPinnedVillages, getPinnedVillages, removePinnedVillage } from '../lib/pinnedVillages';
import { useLanguage } from '../context/LanguageContext';
import {
  Button,
  DataNotice,
  ErrorState,
  LoadingState,
  PageHeader,
  SearchInput,
  StatusBadge,
  Toast,
} from '../components/ui';

export default function MyVillagePage() {
  const { lang, t } = useLanguage();
  const isMr = lang === 'mr';
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [pinned, setPinned] = useState<string[]>(() => getPinnedVillages());
  const [toastMsg, setToastMsg] = useState('');
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  const overviewQuery = useQuery({ queryKey: ['overview'], queryFn: api.getOverview });
  const nearbyQuery = useQuery({
    queryKey: ['nearby-my-village', coords?.lat, coords?.lng],
    queryFn: () => api.getNearby(coords!.lat, coords!.lng, 5),
    enabled: Boolean(coords),
  });

  const stations = useMemo(() => overviewQuery.data?.data ?? [], [overviewQuery.data]);
  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return stations.slice(0, 12);
    return stations.filter((s) => s.location.toLowerCase().includes(q)).slice(0, 12);
  }, [stations, search]);

  const handleGps = () => {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError(t.common.gpsError);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        setGpsError(t.common.gpsError);
        setLocating(false);
      },
      { timeout: 10000 }
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.nav5.myVillage}
        lead={
          isMr
            ? 'तुमच्या गावाचे पाणी सुरक्षित आहे का ते पहा — नाव शोधा, GPS वापरा किंवा पिन केलेले गाव उघडा.'
            : 'Check whether your village groundwater is safe — search by name, use GPS, or open a pinned village.'
        }
      />

      <DataNotice />

      <section className="bg-surface border border-line rounded p-5 shadow-soft space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (matches[0]) navigate(`/village/${encodeURIComponent(matches[0].location)}`);
          }}
          className="flex flex-col sm:flex-row gap-3 sm:items-end"
        >
          <SearchInput
            id="my-village-search"
            label={t.common.searchLabel}
            placeholder={t.common.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            large
          />
          <Button type="submit" className="sm:w-auto w-full min-h-[52px]">
            {t.common.viewRecord}
          </Button>
          <Button
            variant="secondary"
            onClick={handleGps}
            disabled={locating}
            className="sm:w-auto w-full min-h-[52px]"
          >
            <FiNavigation size={16} aria-hidden="true" />
            {locating ? t.common.locating : t.common.useLocation}
          </Button>
        </form>
        {gpsError && (
          <p role="alert" className="text-sm text-critical font-medium">
            {gpsError}
          </p>
        )}

        {nearbyQuery.data?.data && nearbyQuery.data.data.length > 0 && (
          <div className="pt-3 border-t border-line space-y-2">
            <h2 className="text-sm font-bold text-ink">{t.home.nearestPrompt}</h2>
            <ul className="divide-y divide-line border border-line rounded overflow-hidden">
              {nearbyQuery.data.data.map((s) => (
                <li
                  key={s.location}
                  className="flex items-center justify-between gap-3 px-4 py-3 bg-canvas"
                >
                  <div>
                    <Link
                      to={`/village/${encodeURIComponent(s.location)}`}
                      className="text-base font-semibold text-river underline"
                    >
                      {s.location}
                    </Link>
                    <p className="text-xs text-muted tabular-nums">
                      {s.distanceKm} km · {s.year}
                    </p>
                  </div>
                  <StatusBadge status={s.status} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {pinned.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-ink inline-flex items-center gap-2">
                <FiBookmark size={18} className="text-aqua" aria-hidden="true" />
                {t.features.pinnedHeading}
              </h2>
              <p className="text-xs text-muted">{t.features.pinnedNote}</p>
            </div>
            <Button
              variant="secondary"
              onClick={() => {
                setPinned(clearPinnedVillages());
                setToastMsg(isMr ? 'सर्व पिन केलेली गावे काढली.' : 'Cleared all pinned villages.');
              }}
            >
              {isMr ? 'सर्व काढा' : 'Clear all'}
            </Button>
          </div>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pinned.map((name) => (
              <li
                key={name}
                className="flex items-center justify-between gap-2 p-3 bg-surface border border-line rounded shadow-soft"
              >
                <Link
                  to={`/village/${encodeURIComponent(name)}`}
                  className="text-base font-semibold text-river underline truncate min-h-[44px] flex items-center"
                >
                  {name}
                </Link>
                <button
                  type="button"
                  aria-label={`${t.features.remove} ${name}`}
                  onClick={() => setPinned(removePinnedVillage(name))}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded border border-line text-muted hover:text-critical hover:bg-critical-bg"
                >
                  <FiX size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-ink">
          {isMr ? 'नाशिक स्थानके' : 'Quick village picker'}
        </h2>
        {overviewQuery.isLoading && <LoadingState />}
        {overviewQuery.error && (
          <ErrorState
            message={overviewQuery.error.message}
            onRetry={() => overviewQuery.refetch()}
          />
        )}
        {!overviewQuery.isLoading && !overviewQuery.error && (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {matches.map((s) => (
              <li key={s.location}>
                <Link
                  to={`/village/${encodeURIComponent(s.location)}`}
                  className="flex items-center justify-between gap-3 p-4 min-h-[68px] bg-surface border border-line rounded shadow-soft hover:border-aqua"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-ink truncate">{s.location}</p>
                    <p className="text-xs text-muted tabular-nums">
                      {t.common.depth}: {s.groundwaterLevel} m · {s.year}
                    </p>
                  </div>
                  <StatusBadge status={s.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      {toastMsg && <Toast message={toastMsg} onClose={() => setToastMsg('')} />}
    </div>
  );
}
