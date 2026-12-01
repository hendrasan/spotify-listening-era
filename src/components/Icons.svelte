<script lang="ts">
  interface Props {
    name:
      | 'disc'
      | 'plug'
      | 'refresh'
      | 'search'
      | 'copy'
      | 'check'
      | 'close'
      | 'external'
      | 'download'
      | 'upload'
      | 'chevron-left'
      | 'chevron-right'
      | 'alert'
      | 'sliders';
    size?: number;
  }

  let { name, size = 16 }: Props = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.8"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {#if name === 'disc'}
    <circle cx="12" cy="12" r="9.5" />
    <circle cx="12" cy="12" r="2.75" />
    <path d="M12 5.5a6.5 6.5 0 0 1 6.5 6.5" />
  {:else if name === 'plug'}
    <path d="M12 22v-5" />
    <path d="M9 8V2" />
    <path d="M15 8V2" />
    <path d="M18 8v5a6 6 0 0 1-12 0V8z" />
  {:else if name === 'refresh'}
    <path d="M21 12a9 9 0 0 0-15.5-6.36L3 8" />
    <path d="M3 3v5h5" />
    <path d="M3 12a9 9 0 0 0 15.5 6.36L21 16" />
    <path d="M16 16h5v5" />
  {:else if name === 'search'}
    <circle cx="11" cy="11" r="7.5" />
    <path d="m20 20-3.8-3.8" />
  {:else if name === 'copy'}
    <rect x="9" y="9" width="12" height="12" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  {:else if name === 'check'}
    <path d="M20 6 9 17l-5-5" />
  {:else if name === 'close'}
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  {:else if name === 'external'}
    <path d="M14 4h6v6" />
    <path d="M10 14 20 4" />
    <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  {:else if name === 'download'}
    <path d="M12 3v12" />
    <path d="m7 10 5 5 5-5" />
    <path d="M5 20h14" />
  {:else if name === 'upload'}
    <path d="M12 15V3" />
    <path d="m7 8 5-5 5 5" />
    <path d="M5 20h14" />
  {:else if name === 'chevron-left'}
    <path d="m15 18-6-6 6-6" />
  {:else if name === 'chevron-right'}
    <path d="m9 18 6-6-6-6" />
  {:else if name === 'alert'}
    <circle cx="12" cy="12" r="9.5" />
    <path d="M12 8v5" />
    <path d="M12 16.5h.01" />
  {:else if name === 'sliders'}
    <path d="M4 21v-7" />
    <path d="M4 10V3" />
    <path d="M12 21v-9" />
    <path d="M12 8V3" />
    <path d="M20 21v-5" />
    <path d="M20 12V3" />
    <path d="M2 14h4" />
    <path d="M10 8h4" />
    <path d="M18 16h4" />
  {/if}
</svg>
