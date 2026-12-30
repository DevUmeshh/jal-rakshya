import { ALERT_THRESHOLDS, STATUS_COLORS, type WaterStatus } from '../../../shared/thresholds';
import { useLanguage } from '../context/LanguageContext';

interface WellCrossSectionProps {
  depthMeters: number;
  districtAvgDepth?: number;
  status: WaterStatus;
  year: number;
}

/**
 * Accessible SVG cross-section diagram visualizing recorded groundwater depth
 * below ground surface (0–25 m scale) against project alert thresholds.
 */
export function WellCrossSection({
  depthMeters,
  districtAvgDepth,
  status,
  year,
}: WellCrossSectionProps) {
  const { lang } = useLanguage();
  const isMr = lang === 'mr';

  const maxDepth = Math.max(22, Math.ceil(depthMeters / 5) * 5 + 2);
  const topY = 44;
  const bottomY = 236;
  const height = bottomY - topY;
  const yForDepth = (d: number) => topY + (Math.max(0, Math.min(maxDepth, d)) / maxDepth) * height;

  const waterY = yForDepth(depthMeters);
  const warnY = yForDepth(ALERT_THRESHOLDS.warningWaterLevel);
  const critY = yForDepth(ALERT_THRESHOLDS.criticalWaterLevel);
  const avgY = districtAvgDepth !== undefined ? yForDepth(districtAvgDepth) : null;

  return (
    <figure className="bg-surface border border-line rounded p-4 shadow-soft space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-bold text-ink">
          {isMr ? 'विहीर पाणी खोली आकृती' : 'Well water-depth cross-section'}
        </h3>
        <span className="text-xs text-muted tabular-nums">
          {isMr ? `नोंद वर्ष ${year} · स्केल 0–${maxDepth} m` : `Year ${year} · Scale 0–${maxDepth} m`}
        </span>
      </div>

      <svg
        viewBox="0 0 360 260"
        className="w-full max-w-[420px] mx-auto block"
        role="img"
        aria-label={
          isMr
            ? `जमिनीपासून ${depthMeters} मीटर खोलीवर पाणी`
            : `Groundwater table recorded at ${depthMeters} metres below ground surface`
        }
      >
        {/* Soil layers */}
        <rect x="20" y={topY} width="320" height="24" fill="#D9C7A7" opacity="0.55" />
        <rect x="20" y={topY + 24} width="320" height="60" fill="#BFA482" opacity="0.35" />
        <rect
          x="20"
          y={topY + 84}
          width="320"
          height={bottomY - (topY + 84)}
          fill="#9EA9B0"
          opacity="0.28"
        />

        {/* Ground surface */}
        <line x1="20" y1={topY} x2="340" y2={topY} stroke="#1B4965" strokeWidth="3" />
        <text
          x="122"
          y={topY - 12}
          fontSize="11"
          fontWeight="600"
          fill="currentColor"
          textAnchor="end"
        >
          {isMr ? 'जमीन पातळी (0 m)' : 'Ground surface (0 m)'}
        </text>

        {/* Simple well casing */}
        <rect
          x="130"
          y={topY - 12}
          width="84"
          height={bottomY - topY + 12}
          fill="#FFFFFF"
          stroke="#46606D"
          strokeWidth="2.5"
          rx="2"
        />

        {/* Water column inside well */}
        <rect
          x="131.5"
          y={waterY}
          width="81"
          height={Math.max(2, bottomY - waterY)}
          fill="#2BB3C0"
          opacity="0.72"
        />
        <line
          x1="130"
          y1={waterY}
          x2="214"
          y2={waterY}
          stroke={STATUS_COLORS[status]}
          strokeWidth="3"
        />

        {/* Depth dimension arrow */}
        <line
          x1="108"
          y1={topY}
          x2="108"
          y2={waterY}
          stroke={STATUS_COLORS[status]}
          strokeWidth="2"
          strokeDasharray="3 3"
        />
        <circle cx="108" cy={waterY} r="4" fill={STATUS_COLORS[status]} />
        <text
          x="100"
          y={(topY + waterY) / 2 + 4}
          fontSize="12"
          fontWeight="700"
          fill={STATUS_COLORS[status]}
          textAnchor="end"
        >
          {depthMeters} m
        </text>

        {/* Warning / Critical reference ticks */}
        <line
          x1="214"
          y1={warnY}
          x2="246"
          y2={warnY}
          stroke="#8A5300"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <text x="250" y={warnY + 4} fontSize="10" fill="#8A5300" fontWeight="600">
          {ALERT_THRESHOLDS.warningWaterLevel} m ({isMr ? 'इशारा' : 'warn'})
        </text>

        <line
          x1="214"
          y1={critY}
          x2="246"
          y2={critY}
          stroke="#A32626"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <text x="250" y={critY + 4} fontSize="10" fill="#A32626" fontWeight="600">
          {ALERT_THRESHOLDS.criticalWaterLevel} m ({isMr ? 'गंभीर' : 'crit'})
        </text>

        {/* District average marker */}
        {avgY !== null && districtAvgDepth !== undefined && (
          <>
            <line x1="122" y1={avgY} x2="130" y2={avgY} stroke="#1B4965" strokeWidth="2.5" />
            <text
              x="24"
              y={Math.min(bottomY - 4, avgY + 14)}
              fontSize="9.5"
              fill="#1B4965"
              fontWeight="600"
            >
              {isMr ? `जिल्हा सरासरी: ${districtAvgDepth} m` : `District avg: ${districtAvgDepth} m`}
            </text>
          </>
        )}

        {/* Water column label */}
        {bottomY - waterY >= 24 && (
          <text
            x="172"
            y={Math.min(bottomY - 10, waterY + 20)}
            fontSize="10"
            fontWeight="700"
            fill="#102A37"
            textAnchor="middle"
          >
            {isMr ? 'पाणी पातळी' : 'Water level'}
          </text>
        )}

        {/* Scale bottom */}
        <text x="172" y={bottomY + 16} fontSize="10" fill="#46606D" textAnchor="middle">
          {maxDepth} m {isMr ? 'संदर्भ खोली' : 'reference depth'}
        </text>
      </svg>

      <figcaption className="text-xs text-muted text-center">
        {isMr
          ? 'सरळ आकृती: वरून जेवढी खोल पातळी, तेवढा भूजल ताण अधिक.'
          : 'Illustrative diagram scaled to recorded depth below ground level (deeper line = higher stress).'}
      </figcaption>
    </figure>
  );
}
