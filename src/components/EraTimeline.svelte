<script lang="ts">
  import type { EraPeriod, TimelinePoint } from '../lib/types';

  interface Props {
    periods: EraPeriod[];
    timeline: TimelinePoint[];
    dominantMacroGenres: string[];
    selectedPeriodId: string;
    mode: 'eras' | 'years';
    onSelectPeriod: (id: string) => void;
  }

  let {
    periods,
    timeline,
    dominantMacroGenres,
    selectedPeriodId,
    mode,
    onSelectPeriod
  }: Props = $props();

  const SERIES_VARS = [
    'var(--color-series-0)',
    'var(--color-series-1)',
    'var(--color-series-2)',
    'var(--color-series-3)',
    'var(--color-series-4)',
    'var(--color-series-5)'
  ];

  const riverGenres = $derived([...dominantMacroGenres, 'Other']);

  function getSeriesColor(index: number, name: string): string {
    if (name === 'Other') return 'var(--color-series-other)';
    return SERIES_VARS[index % SERIES_VARS.length];
  }

  // SVG dimensions for stacked genre river
  const SVG_W = 1000;
  const SVG_H = 196;
  const PAD_L = 8;
  const PAD_R = 8;
  const PAD_T = 14;
  const PAD_B = 28;
  const PLOT_W = SVG_W - PAD_L - PAD_R;
  const PLOT_H = SVG_H - PAD_T - PAD_B;

  let hoverIndex = $state<number | null>(null);

  const totalTracks = $derived(periods.reduce((s, p) => s + p.trackCount, 0));

  function xForTimelineIndex(idx: number): number {
    if (timeline.length <= 1) return PAD_L + PLOT_W / 2;
    return PAD_L + (idx / (timeline.length - 1)) * PLOT_W;
  }

  interface StackedLayer {
    name: string;
    color: string;
    pathD: string;
  }

  const stackedLayers = $derived.by<StackedLayer[]>(() => {
    if (timeline.length === 0) return [];

    // For each timeline point, compute cumulative y0..y1 for each genre
    const cumulative: { y0: number; y1: number }[][] = timeline.map(() => []);
    for (let i = 0; i < timeline.length; i++) {
      let acc = 0;
      const shares = timeline[i].macroGenreShares;
      for (const g of riverGenres) {
        const val = shares[g] ?? 0;
        const y0 = acc;
        const y1 = Math.min(1, acc + val);
        cumulative[i].push({ y0, y1 });
        acc = y1;
      }
    }

    return riverGenres.map((genre, gIdx) => {
      const topPts: { x: number; y: number }[] = [];
      const botPts: { x: number; y: number }[] = [];

      for (let i = 0; i < timeline.length; i++) {
        const x = xForTimelineIndex(i);
        const { y0, y1 } = cumulative[i][gIdx];
        topPts.push({ x, y: PAD_T + (1 - y1) * PLOT_H });
        botPts.push({ x, y: PAD_T + (1 - y0) * PLOT_H });
      }

      if (topPts.length === 1) {
        const x0 = PAD_L;
        const x1 = PAD_L + PLOT_W;
        const pathD = `M ${x0} ${topPts[0].y} L ${x1} ${topPts[0].y} L ${x1} ${botPts[0].y} L ${x0} ${botPts[0].y} Z`;
        return { name: genre, color: getSeriesColor(gIdx, genre), pathD };
      }

      // Smooth horizontal cubic bezier along top, then back along bottom
      let d = `M ${topPts[0].x.toFixed(1)} ${topPts[0].y.toFixed(1)}`;
      for (let i = 0; i < topPts.length - 1; i++) {
        const curr = topPts[i];
        const next = topPts[i + 1];
        const cx = ((curr.x + next.x) / 2).toFixed(1);
        d += ` C ${cx} ${curr.y.toFixed(1)}, ${cx} ${next.y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
      }
      const lastBot = botPts[botPts.length - 1];
      d += ` L ${lastBot.x.toFixed(1)} ${lastBot.y.toFixed(1)}`;
      for (let i = botPts.length - 1; i > 0; i--) {
        const curr = botPts[i];
        const prev = botPts[i - 1];
        const cx = ((curr.x + prev.x) / 2).toFixed(1);
        d += ` C ${cx} ${curr.y.toFixed(1)}, ${cx} ${prev.y.toFixed(1)}, ${prev.x.toFixed(1)} ${prev.y.toFixed(1)}`;
      }
      d += ' Z';

      return {
        name: genre,
        color: getSeriesColor(gIdx, genre),
        pathD: d
      };
    });
  });

  // Compute highlighted x-band for the selected period on the river chart
  const selectedBand = $derived.by(() => {
    const indices: number[] = [];
    timeline.forEach((pt, i) => {
      if (pt.eraId === selectedPeriodId) indices.push(i);
    });
    if (indices.length === 0 || timeline.length <= 1) return null;
    const step = PLOT_W / Math.max(timeline.length - 1, 1);
    const xStart = Math.max(PAD_L, xForTimelineIndex(indices[0]) - step * 0.4);
    const xEnd = Math.min(PAD_L + PLOT_W, xForTimelineIndex(indices[indices.length - 1]) + step * 0.4);
    return { x: xStart, width: Math.max(12, xEnd - xStart) };
  });

  // Axis tick indices (5 to 7 evenly spaced labels)
  const axisTicks = $derived.by(() => {
    if (timeline.length === 0) return [];
    const maxTicks = 7;
    if (timeline.length <= maxTicks) {
      return timeline.map((pt, i) => ({ x: xForTimelineIndex(i), label: pt.label }));
    }
    const ticks: { x: number; label: string }[] = [];
    for (let k = 0; k < maxTicks; k++) {
      const idx = Math.round((k / (maxTicks - 1)) * (timeline.length - 1));
      ticks.push({ x: xForTimelineIndex(idx), label: timeline[idx].label });
    }
    return ticks;
  });

  const hoveredPoint = $derived(hoverIndex !== null ? timeline[hoverIndex] ?? null : null);

  function handleRiverPointerMove(e: PointerEvent) {
    if (timeline.length === 0) return;
    const svg = e.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * SVG_W;
    const clamped = Math.max(PAD_L, Math.min(PAD_L + PLOT_W, relX));
    const ratio = (clamped - PAD_L) / PLOT_W;
    hoverIndex = Math.round(ratio * (timeline.length - 1));
  }

  function handleRiverClick() {
    if (hoveredPoint) {
      onSelectPeriod(hoveredPoint.eraId);
    }
  }

  function handleRiverKeydown(e: KeyboardEvent) {
    if (timeline.length === 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      hoverIndex = hoverIndex === null ? 0 : Math.min(timeline.length - 1, hoverIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      hoverIndex = hoverIndex === null ? timeline.length - 1 : Math.max(0, hoverIndex - 1);
    } else if ((e.key === 'Enter' || e.key === ' ') && hoveredPoint) {
      e.preventDefault();
      onSelectPeriod(hoveredPoint.eraId);
    }
  }

  function handleStripKeydown(e: KeyboardEvent, idx: number) {
    if (e.key === 'ArrowRight' && idx < periods.length - 1) {
      e.preventDefault();
      onSelectPeriod(periods[idx + 1].id);
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      onSelectPeriod(periods[idx - 1].id);
    }
  }
</script>

<section class="timeline-shell" aria-label="Listening eras timeline">
  <div class="section-head">
    <div>
      <h2 class="section-title">
        {mode === 'eras' ? 'Listening eras over time' : 'Year-by-year listening archive'}
      </h2>
      <p class="section-sub">
        Select any block below to inspect what defined that period and how your taste shifted.
      </p>
    </div>

    <div class="river-legend" aria-label="Genre river legend">
      {#each riverGenres as genre, idx}
        <span class="legend-item">
          <span class="swatch" style:background-color={getSeriesColor(idx, genre)}></span>
          <span>{genre}</span>
        </span>
      {/each}
    </div>
  </div>

  <!-- Proportional Era / Year Selector Strip -->
  <div class="era-strip" role="tablist" aria-label="Select a listening period">
    {#each periods as period, idx (period.id)}
      {@const isSelected = period.id === selectedPeriodId}
      {@const weight = Math.max(12, Math.round((period.trackCount / Math.max(totalTracks, 1)) * 100))}
      <button
        type="button"
        role="tab"
        aria-selected={isSelected}
        class="era-block"
        class:selected={isSelected}
        style:flex={`${weight} 1 0%`}
        onclick={() => onSelectPeriod(period.id)}
        onkeydown={(e) => handleStripKeydown(e, idx)}
      >
        <span class="era-bar-top" style:background-color={SERIES_VARS[period.colorSlot % SERIES_VARS.length]}></span>
        <span class="era-block-dates tabular">{period.dateRangeLabel}</span>
        <span class="era-block-name">{period.label}</span>
        <span class="era-block-meta tabular">
          {period.trackCount} {period.trackCount === 1 ? 'track' : 'tracks'}
          {#if period.shiftFromPrevious && period.shiftFromPrevious.distance >= 0.35}
            <span class="shift-pill" title="Noticeable taste shift from previous period">
              {Math.round(period.shiftFromPrevious.distance * 100)}% shift
            </span>
          {/if}
        </span>
      </button>
    {/each}
  </div>

  <!-- Continuous Genre River SVG -->
  <div class="river-wrap">
    <div class="river-header">
      <span class="river-caption">Genre share across saved tracks</span>
      {#if hoveredPoint}
        <span class="river-readout tabular">
          <strong>{hoveredPoint.label}</strong>
          <span>{hoveredPoint.trackCount} saved</span>
          {#each dominantMacroGenres.slice(0, 3) as g}
            {@const pct = Math.round((hoveredPoint.macroGenreShares[g] ?? 0) * 100)}
            {#if pct > 0}
              <span>{g} {pct}%</span>
            {/if}
          {/each}
        </span>
      {:else}
        <span class="river-hint">Hover to scrub, click to jump to period</span>
      {/if}
    </div>

    <svg
      viewBox={`0 0 ${SVG_W} ${SVG_H}`}
      class="river-svg"
      role="slider"
      tabindex="0"
      aria-label="Genre share over time; use left and right arrows to scrub and enter to select period"
      aria-valuemin={0}
      aria-valuemax={Math.max(0, timeline.length - 1)}
      aria-valuenow={hoverIndex ?? 0}
      aria-valuetext={hoveredPoint ? hoveredPoint.label : undefined}
      onpointermove={handleRiverPointerMove}
      onpointerleave={() => (hoverIndex = null)}
      onclick={handleRiverClick}
      onkeydown={handleRiverKeydown}
    >
      <!-- Hairline horizontal reference lines -->
      {#each [0.25, 0.5, 0.75] as frac}
        <line
          x1={PAD_L}
          x2={PAD_L + PLOT_W}
          y1={PAD_T + frac * PLOT_H}
          y2={PAD_T + frac * PLOT_H}
          stroke="var(--color-rule)"
          stroke-width="1"
        />
      {/each}

      <!-- Stacked Genre Layers -->
      {#each stackedLayers as layer (layer.name)}
        <path d={layer.pathD} fill={layer.color} opacity="0.88" />
      {/each}

      <!-- Selected Period Framing Band -->
      {#if selectedBand}
        <rect
          x={selectedBand.x}
          y={PAD_T}
          width={selectedBand.width}
          height={PLOT_H}
          fill="none"
          stroke="var(--color-ink)"
          stroke-width="1.5"
        />
      {/if}

      <!-- Hover scrub line -->
      {#if hoverIndex !== null}
        {@const hx = xForTimelineIndex(hoverIndex)}
        <line
          x1={hx}
          x2={hx}
          y1={PAD_T}
          y2={PAD_T + PLOT_H}
          stroke="var(--color-ink)"
          stroke-width="1.5"
        />
      {/if}

      <!-- Bottom axis baseline & ticks -->
      <line
        x1={PAD_L}
        x2={PAD_L + PLOT_W}
        y1={PAD_T + PLOT_H}
        y2={PAD_T + PLOT_H}
        stroke="var(--color-rule-strong)"
        stroke-width="1"
      />
      {#each axisTicks as tick}
        <text
          x={tick.x}
          y={SVG_H - 7}
          text-anchor={tick.x < 50 ? 'start' : tick.x > SVG_W - 50 ? 'end' : 'middle'}
          class="axis-label tabular"
        >
          {tick.label}
        </text>
      {/each}
    </svg>
  </div>
</section>

<style>
  .timeline-shell {
    background-color: var(--color-elevated);
    border: 1px solid var(--color-rule);
    border-radius: var(--radius-lg);
    padding: var(--space-5);
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .section-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: var(--space-4);
    flex-wrap: wrap;
  }

  .section-title {
    font-family: var(--font-display);
    font-size: var(--text-xl);
    font-weight: 400;
    line-height: 1.15;
    color: var(--color-ink);
  }

  .section-sub {
    font-size: var(--text-sm);
    color: var(--color-muted);
    margin-top: var(--space-1);
  }

  .river-legend {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    font-size: var(--text-xs);
    color: var(--color-ink-2);
  }

  .legend-item {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }

  .swatch {
    width: 10px;
    height: 10px;
    border-radius: 2px;
    display: inline-block;
    flex-shrink: 0;
  }

  .era-strip {
    display: flex;
    gap: var(--space-2);
    width: 100%;
    overflow-x: auto;
    padding-bottom: 2px;
  }

  .era-block {
    position: relative;
    min-width: 150px;
    text-align: left;
    background-color: var(--color-paper);
    border: 1px solid var(--color-rule);
    border-radius: var(--radius-md);
    padding: var(--space-3) var(--space-3) var(--space-3);
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    transition: border-color var(--dur-micro) var(--ease-out), background-color var(--dur-micro) var(--ease-out);
  }

  .era-block:hover {
    border-color: var(--color-rule-strong);
    background-color: var(--color-surface);
  }

  .era-block.selected {
    background-color: var(--color-elevated);
    border-color: var(--color-ink);
    box-shadow: inset 0 0 0 1px var(--color-ink);
  }

  .era-bar-top {
    display: block;
    width: 100%;
    height: 4px;
    border-radius: 2px;
    margin-bottom: var(--space-1);
  }

  .era-block-dates {
    font-size: var(--text-xs);
    color: var(--color-muted);
  }

  .era-block-name {
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--color-ink);
    line-height: 1.3;
  }

  .era-block-meta {
    margin-top: auto;
    padding-top: var(--space-2);
    font-size: var(--text-xs);
    color: var(--color-ink-2);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    flex-wrap: wrap;
  }

  .shift-pill {
    background-color: var(--color-accent-soft);
    color: var(--color-accent);
    padding: 0.08rem 0.4rem;
    border-radius: var(--radius-sm);
    font-weight: 600;
  }

  .river-wrap {
    border-top: 1px solid var(--color-rule);
    padding-top: var(--space-3);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .river-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-3);
    min-height: 22px;
    flex-wrap: wrap;
  }

  .river-caption {
    font-size: var(--text-xs);
    font-weight: 600;
    color: var(--color-ink-2);
  }

  .river-hint {
    font-size: var(--text-xs);
    color: var(--color-muted);
  }

  .river-readout {
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
    font-size: var(--text-xs);
    color: var(--color-ink);
    flex-wrap: wrap;
  }

  .river-svg {
    width: 100%;
    height: auto;
    display: block;
    cursor: crosshair;
  }

  .axis-label {
    fill: var(--color-muted);
    font-size: 11px;
    font-family: var(--font-body);
  }

  @media (max-width: 720px) {
    .timeline-shell {
      padding: var(--space-4);
    }
  }
</style>
