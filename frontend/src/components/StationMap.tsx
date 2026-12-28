import { useEffect } from 'react';
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { STATUS_COLORS, type WaterStatus } from '../../../shared/thresholds';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import type { StationOverview } from '../types/api';

function Recenter({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom, { animate: false });
  }, [center, zoom, map]);
  return null;
}

interface StationMapProps {
  stations: StationOverview[];
  center?: [number, number];
  zoom?: number;
  heightClass?: string;
  onSelectStation?: (name: string) => void;
  highlighted?: string;
}

export function StationMap({
  stations,
  center = [20.02, 73.82],
  zoom = 9,
  heightClass = 'h-[360px] sm:h-[440px]',
  onSelectStation,
  highlighted,
}: StationMapProps) {
  const { darkMode } = useTheme();
  const { t } = useLanguage();
  const tileUrl = darkMode
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  const attribution = darkMode
    ? '&copy; <a href="https://carto.com">CARTO</a>'
    : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

  const statusColor = (s: WaterStatus) => STATUS_COLORS[s];

  return (
    <div
      className={`w-full border border-line rounded-t-sm overflow-hidden bg-subtle ${heightClass}`}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        preferCanvas={true}
        className="w-full h-full z-0"
      >
        <Recenter center={center} zoom={zoom} />
        <TileLayer url={tileUrl} attribution={attribution} />
        {stations.map((s) => {
          const isFocus = highlighted && s.location.toLowerCase() === highlighted.toLowerCase();
          return (
            <CircleMarker
              key={s.location}
              center={[s.coordinates.latitude, s.coordinates.longitude]}
              radius={isFocus ? 9 : 6}
              pathOptions={{
                color: isFocus ? '#1C242B' : '#FFFFFF',
                weight: isFocus ? 2 : 1,
                fillColor: statusColor(s.status),
                fillOpacity: isFocus ? 1 : 0.85,
              }}
              eventHandlers={
                onSelectStation ? { click: () => onSelectStation(s.location) } : undefined
              }
            >
              <Tooltip direction="top" offset={[0, -6]}>
                <div className="text-xs leading-snug">
                  <p className="font-semibold">{s.location}</p>
                  <p>
                    {t.status[s.status]} — {t.common.score} {s.waterScore}/100 ({s.year})
                  </p>
                  <p>
                    {t.common.depth} {s.groundwaterLevel} m · {t.common.rainfall} {s.rainfall} mm
                  </p>
                </div>
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
