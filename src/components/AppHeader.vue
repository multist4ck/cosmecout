<script setup lang="ts">
import { Download } from 'lucide-vue-next';

interface Props {
  embedded?: boolean;
  hasScenarioB: boolean;
}

defineProps<Props>();

const emit = defineEmits<{
  exportCsv: [];
}>();
</script>

<template>
  <header
    class="no-print border-b border-[var(--cs-border)] bg-[var(--cs-surface)]"
    :class="embedded ? '' : 'sticky top-0 z-30'"
  >
    <div
      class="mx-auto flex max-w-[1320px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8"
    >
      <a
        href="#calculateur"
        class="cs-heading text-xl font-bold tracking-tight text-[var(--cs-ink)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--cs-brand)]"
      >
        CosméCoût
      </a>

      <nav
        aria-label="Sections de la calculatrice"
        class="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--cs-ink-secondary)]"
      >
        <a
          href="#calculateur"
          class="py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--cs-ink)] hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--cs-brand)]"
        >
          Calculateur
        </a>
        <a
          href="#vente-marge"
          class="py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--cs-ink)] hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--cs-brand)]"
        >
          Vente et marge
        </a>
        <a
          href="#comparaison"
          class="py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--cs-ink)] hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--cs-brand)]"
        >
          {{ hasScenarioB ? 'Comparaison A / B' : 'Comparer (A / B)' }}
        </a>
        <a
          href="#tutoriel"
          class="py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[var(--cs-ink)] hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--cs-brand)]"
        >
          Mode d’emploi
        </a>
      </nav>

      <div class="shrink-0">
        <button
          type="button"
          class="inline-flex min-h-10 items-center gap-2 rounded-[var(--cs-radius-sm)] bg-[var(--cs-brand)] px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--cs-brand-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-brand)] cursor-pointer"
          @click="emit('exportCsv')"
        >
          <Download class="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Exporter CSV</span>
        </button>
      </div>
    </div>
  </header>
</template>
