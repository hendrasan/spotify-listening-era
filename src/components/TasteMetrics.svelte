<script lang="ts">
  import type { TimelinePoint } from '../lib/types';

  interface Props {
    timeline: TimelinePoint[];
    selectedPeriodId: string;
    hasAudioFeatures: boolean;
  }

  let { timeline, selectedPeriodId, hasAudioFeatures }: Props = $props();

  const W = 340;
  const H = 128;
  const PAD_L = 32;
  const PAD_R = 10;
  const PAD_T = 12;
  const PAD_B = 22;
  const PLOT_W = W - PAD_L - PAD_R;
  const PLOT_H = H - PAD_T - PAD_B;

  interface MetricSpec {
    id: string;
    title: string;
    subtitle: string;
    unit: string;
    min: number;
    max: number;
    formatValue: (v: number) => string;
    getValue: (pt: TimelinePoint) => number;
  }

  const metrics = $derived.by<MetricSpec[]>(() => {
    const maxNostalgia = Math.max(15, ...timeline.map((t) => Math.ceil(t.avgNostalgiaGap / 5) * 5));
    const base: MetricSpec[] = [
      {
        id: 'nostalgia',
        title: 'Nostalgia gap',
        subtitle: 'Years between track release and save date',
        unit: 'yrs',
        min: 0,
        max: maxNostalgia,
        formatValue: (v) => `${v.toFixed(1)} yrs`,
        getValue: (pt) => pt.avgNostalgiaGap
      },
      {
        id: 'popularity',
        title: 'Mainstream vs. niche',
        subtitle: 'Average Spotify popularity score (0–100)',
        unit: '',
        min: 0,
        max: 100,
        formatValue: (v) => `${Math.round(v)}`,
        getValue: (pt) => pt.avgPopularity
      }
    ];

    if (hasAudioFeatures && timeline.some((t) => t.avgEnergy !== null)) {
      base.push({
        id: 'energy',
        title: 'Energy level',
        subtitle: 'Average track energy across saved songs',
        unit: '%',
        min: 0,
        max: 100,
        formatValue: (v) => `${Math.round(v)}%`,
        getValue: (pt) => (pt.avgEnergy ?? 0) * 100
      });
    } else {
      const maxDur = Math.max(6, ...timeline.map((t) => Math.ceil(t.avgDurationMin)));
      base.push({
        id: 'duration',
        title: 'Track length',
        subtitle: 'Average saved track duration in minutes',
        unit: 'm',
        min: 0,
        max: maxDur,
        formatValue: (v) => `${v.toFixed(1)}m`,
        getValue: (pt) => pt.avgDurationMin
      });
    }

    return base;
  });

  function xFor(idx: number): number {
    if (timeline.length <= 1) return PAD_L + PLOT_W / 2;
    return PAD_L + (idx / (timeline.length - 1)) * PLOT_W;
  }

  function yFor(val: number, min: number, max: number): number {
    const clamped = Math.max(min, Math.min(max, val));
    const ratio = (clamped - min) / Math.max(max - min, 0.0001);
    return PAD_T + (1 - ratio) * PLOT_H;
  }

  function buildLinePath(spec: MetricSpec): string {
    if (timeline.length === 0) return '';
    return timeline
      .map((pt, i) => {
        const x = xFor(i).toFixed(1);
        const y = yFor(spec.getValue(pt), spec.min, spec.max).toFixed(1);
        return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
      })
      .join(' ');
  }

  const selectedBand = $derived.by(() => {
    const indices: number[] = [];
    timeline.forEach((pt, i) => {
      if (pt.eraId === selectedPeriodId) indices.push(i);
    });
    if (indices.length === 0 || timeline.length <= 1) return null;
    const step = PLOT_W / Math.max(timeline.length - 1, 1);
    const xStart = Math.max(PAD_L, xFor(indices[0]) - step * 0.4);
    const xEnd = Math.min(PAD_L + PLOT_W, xFor(indices[indices.length - 1]) + step * 0.4);
    return { x: xStart, width: Math.max(8, xEnd - xStart) };
  });

  function selectedAverage(spec: MetricSpec): string {
    const matching = timeline.filter((pt) => pt.eraId === selectedPeriodId);
    const source = matching.length > 0 ? matching : timeline;
    if (source.length === 0) return '—';
    const avg = source.reduce((s, pt) => s + spec.getValue(pt), 0) / source.length;
    return spec.formatValue(avg);
  }
</script>

<section class="metrics-grid" aria-label="Taste shift metrics over time">
  {#each metrics as spec (spec.id)}
    <article class="metric-panel">
      <div class="metric-head">
        <div>
          <h3 class="metric-title">{spec.title}</h3>
          <p class="metric-sub">{spec.subtitle}</p>
        </div>
        <span class="metric-figure tabular">{selectedAverage(spec)}</span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        class="metric-svg"
        role="img"
        aria-label={`${spec.title} over time`}
      >
        <!-- Hairline horizontal gridlines (0%, 50%, 100%) -->
        {#each [0, 0.5, 1] as frac}
          {@const y = PAD_T + (1 - frac) * PLOT_H}
          {@const tickVal = Math.round(spec.min + frac * (spec.max - spec.min))}
          <line x1={PAD_L} x2={PAD_L + PLOT_W} y1={y} y2={y} stroke="var(--color-rule)" stroke-width="1" />
          <text x={PAD_L - 6} y={y + 3.5} text-anchor="end" class="y-label tabular">{tickVal}</text>
        {/each}

        <!-- Selected era highlight band -->
        {#if selectedBand}
          <rect
            x={selectedBand.x}
            y={PAD_T}
            width={selectedBand.width}
            height={PLOT_H}
            fill="var(--color-accent-soft)"
            opacity="0.7"
          />
        {/if}

        <!-- Data line (2px stroke, single accent) -->
        {#if timeline.length > 1}
          <path
            d={buildLinePath(spec)}
            fill="none"
            stroke="var(--color-accent)"
            stroke-width="2"
            stroke-linejoin="round"
            stroke-linecap="round"
          />
        {:else if timeline.length === 1}
          <circle
            cx={xFor(0)}
            cy={yFor(spec.getValue(timeline[0]), spec.min, spec.max)}
            r="4"
            fill="var(--color-accent)"
          />
        {/if}

        <!-- Start and end x labels -->
        {#if timeline.length > 0}
          <text x={PAD_L} y={H - 5} text-anchor="start" class="x-label tabular">
            {timeline[0].label}
          </text>
          {#if timeline.length > 1}
            <text x={PAD_L + PLOT_W} y={H - 5} text-anchor="end" class="x-label tabular">
              {timeline[timeline.length - 1].label}
            </text>
          {/if}
        {/if}
      </svg>
    </article>
  {/each}
</section>

<style>
  .metrics-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-4);
  }

  .metric-panel {
    background-color: var(--color-elevated);
    border: 1px solid var(--color-rule);
    border-radius: var(--radius-lg);
    padding: var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .metric-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--space-2);
  }

  .metric-title {
    font-size: var(--text-base);
    font-weight: 600;
    color: var(--color-ink);
  }

  .metric-sub {
    font-size: var(--text-xs);
    color: var(--color-muted);
    margin-top: 2px;
  }

  .metric-figure {
    font-size: var(--text-md);
    font-weight: 700;
    color: var(--color-ink);
    white-space: nowrap;
  }

  .metric-svg {
    width: 100%;
    height: auto;
    display: block;
  }

  .y-label,
  .x-label {
    fill: var(--color-muted);
    font-size: 10px;
    font-family: var(--font-body);
  }

  @media (max-width: 960px) {
    .metrics-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
