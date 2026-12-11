<script setup lang="ts">
import { computed } from 'vue';
import { Copy, Plus, X } from 'lucide-vue-next';
import { compareScenarios } from '../core/calculator';
import type {
  CurrencyCode,
  ScenarioEvaluation,
  ScenarioInput,
} from '../core/types';

interface Props {
  scenarioA: ScenarioInput;
  evalA: ScenarioEvaluation;
  hasScenarioB: boolean;
  scenarioB: ScenarioInput;
  evalB: ScenarioEvaluation;
  currency: CurrencyCode;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  enableB: [];
  duplicateAToB: [];
  disableB: [];
  selectScenario: [id: 'A' | 'B'];
}>();

const rows = computed(() =>
  compareScenarios(
    props.evalA,
    props.evalB,
    props.scenarioA,
    props.scenarioB,
    props.currency,
  ),
);

function deltaToneClass(key: string, isNegative?: boolean, status?: string): string {
  if (status !== 'value' || isNegative === undefined) {
    return 'text-[var(--cs-ink-muted)]';
  }
  // For costs, a negative B - A is favorable (lower cost)
  if (key === 'totalCost' || key === 'unitCost') {
    return isNegative ? 'text-[var(--cs-positive)]' : 'text-[var(--cs-ink)]';
  }
  // For margins and rates, positive B - A is favorable, negative is unfavorable
  if (key === 'marginPerUnit' || key === 'marginRatePercent') {
    return isNegative ? 'text-[var(--cs-danger)]' : 'text-[var(--cs-positive)]';
  }
  return 'text-[var(--cs-ink)]';
}
</script>

<template>
  <section
    id="comparaison"
    aria-labelledby="comparison-heading"
    class="scroll-mt-24 rounded-[var(--cs-radius-lg)] border border-[var(--cs-border)] bg-[var(--cs-surface)] p-5 sm:p-6"
  >
    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--cs-border)] pb-4">
      <div>
        <h2
          id="comparison-heading"
          class="cs-heading text-xl font-semibold text-[var(--cs-ink)]"
        >
          Comparaison des scénarios A et B
        </h2>
        <p class="mt-1 text-[13px] leading-relaxed text-[var(--cs-ink-muted)]">
          Comparez deux tailles de lot, deux fournisseurs ou une fabrication interne face à une marque blanche sur les mêmes indicateurs HT.
        </p>
      </div>

      <div class="no-print flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--cs-radius-sm)] border border-[var(--cs-border-strong)] bg-[var(--cs-surface)] px-3 py-1.5 text-xs font-medium text-[var(--cs-ink)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--cs-surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-brand)] cursor-pointer"
          @click="emit('duplicateAToB')"
        >
          <Copy class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Dupliquer A dans B</span>
        </button>

        <button
          v-if="!hasScenarioB"
          type="button"
          class="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--cs-radius-sm)] bg-[var(--cs-brand)] px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--cs-brand-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-brand)] cursor-pointer"
          @click="emit('enableB')"
        >
          <Plus class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Activer le scénario B</span>
        </button>

        <button
          v-else
          type="button"
          class="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--cs-radius-sm)] px-3 py-1.5 text-xs font-medium text-[var(--cs-ink-muted)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--cs-surface-subtle)] hover:text-[var(--cs-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-brand)] cursor-pointer"
          @click="emit('disableB')"
        >
          <X class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Masquer B</span>
        </button>
      </div>
    </div>

    <!-- État Scénario B inactif -->
    <div
      v-if="!hasScenarioB"
      class="mt-6 flex flex-col items-start justify-between gap-4 rounded-[var(--cs-radius-md)] border border-dashed border-[var(--cs-border-strong)] bg-[var(--cs-surface-subtle)] p-5 sm:flex-row sm:items-center"
    >
      <div>
        <p class="text-sm font-medium text-[var(--cs-ink)]">
          Le scénario B est facultatif et actuellement inactif.
        </p>
        <p class="mt-1 text-[13px] leading-relaxed text-[var(--cs-ink-muted)]">
          Dupliquez le scénario A dans B pour ajuster une taille de lot, ou activez un scénario B vide pour comparer un devis fournisseur.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          class="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--cs-radius-sm)] bg-[var(--cs-brand)] px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--cs-brand-hover)] cursor-pointer"
          @click="emit('duplicateAToB')"
        >
          <Copy class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Dupliquer A dans B</span>
        </button>
      </div>
    </div>

    <!-- Comparaison active -->
    <template v-else>
      <!-- Vue tableau ordinateur -->
      <div class="mt-5 hidden md:block">
        <table class="w-full border-collapse text-sm">
          <thead>
            <tr class="border-b border-[var(--cs-border)] text-left text-xs text-[var(--cs-ink-muted)]">
              <th scope="col" class="py-3 pr-4 font-medium">Indicateur</th>
              <th scope="col" class="px-4 py-3 text-right font-medium">
                <button
                  type="button"
                  class="text-right font-semibold text-[var(--cs-ink)] hover:text-[var(--cs-brand)] hover:underline cursor-pointer"
                  @click="emit('selectScenario', 'A')"
                >
                  Scénario A · {{ scenarioA.mode === 'fabricant' ? 'Fabricant' : 'Commerçant' }}
                </button>
                <div class="mt-0.5 text-[11px] font-normal text-[var(--cs-ink-muted)]">
                  {{ scenarioA.name }}
                  <span v-if="evalA.isBelowMoqSimulation" class="text-[var(--cs-warning)]"> · Simulation</span>
                </div>
              </th>
              <th scope="col" class="px-4 py-3 text-right font-medium">
                <button
                  type="button"
                  class="text-right font-semibold text-[var(--cs-ink)] hover:text-[var(--cs-brand)] hover:underline cursor-pointer"
                  @click="emit('selectScenario', 'B')"
                >
                  Scénario B · {{ scenarioB.mode === 'fabricant' ? 'Fabricant' : 'Commerçant' }}
                </button>
                <div class="mt-0.5 text-[11px] font-normal text-[var(--cs-ink-muted)]">
                  {{ scenarioB.name }}
                  <span v-if="evalB.isBelowMoqSimulation" class="text-[var(--cs-warning)]"> · Simulation</span>
                </div>
              </th>
              <th scope="col" class="py-3 pl-4 text-right font-medium text-[var(--cs-ink)]">
                Écart (B − A)
              </th>
            </tr>
          </thead>

          <tbody class="divide-y divide-[var(--cs-border)]">
            <tr
              v-for="row in rows"
              :key="row.key"
              class="transition-colors duration-150 hover:bg-[var(--cs-surface-subtle)]/60"
            >
              <th scope="row" class="py-3 pr-4 text-left font-medium text-[var(--cs-ink)]">
                {{ row.label }}
              </th>

              <td class="cs-num px-4 py-3 text-right">
                <span
                  :class="
                    row.valueA.status !== 'value'
                      ? 'font-sans text-xs text-[var(--cs-ink-muted)]'
                      : row.valueA.isNegative && (row.key === 'marginPerUnit' || row.key === 'marginRatePercent')
                        ? 'font-semibold text-[var(--cs-danger)]'
                        : 'text-[var(--cs-ink)]'
                  "
                >
                  {{ row.valueA.formatted }}
                </span>
                <span
                  v-if="row.valueA.isNegative && row.key === 'marginPerUnit'"
                  class="ml-1.5 font-sans text-[11px] font-medium text-[var(--cs-danger)]"
                >
                  (Perte)
                </span>
              </td>

              <td class="cs-num px-4 py-3 text-right">
                <span
                  :class="
                    row.valueB.status !== 'value'
                      ? 'font-sans text-xs text-[var(--cs-ink-muted)]'
                      : row.valueB.isNegative && (row.key === 'marginPerUnit' || row.key === 'marginRatePercent')
                        ? 'font-semibold text-[var(--cs-danger)]'
                        : 'text-[var(--cs-ink)]'
                  "
                >
                  {{ row.valueB.formatted }}
                </span>
                <span
                  v-if="row.valueB.isNegative && row.key === 'marginPerUnit'"
                  class="ml-1.5 font-sans text-[11px] font-medium text-[var(--cs-danger)]"
                >
                  (Perte)
                </span>
              </td>

              <td class="cs-num py-3 pl-4 text-right font-semibold">
                <span
                  :class="
                    row.delta.status !== 'value'
                      ? 'font-sans text-xs font-normal text-[var(--cs-ink-muted)]'
                      : deltaToneClass(row.key, row.delta.isNegative, row.delta.status)
                  "
                >
                  {{ row.delta.formatted }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Vue mobile lisible sans défilement horizontal -->
      <div class="mt-5 space-y-3 md:hidden">
        <div
          v-for="row in rows"
          :key="`mob-${row.key}`"
          class="rounded-[var(--cs-radius-md)] border border-[var(--cs-border)] p-3.5"
        >
          <p class="text-xs font-semibold text-[var(--cs-ink)]">
            {{ row.label }}
          </p>
          <dl class="mt-2.5 space-y-1.5 text-xs">
            <div class="flex items-baseline justify-between gap-3">
              <dt class="text-[var(--cs-ink-muted)]">Scénario A</dt>
              <dd
                class="cs-num font-medium"
                :class="
                  row.valueA.status !== 'value'
                    ? 'font-sans text-[var(--cs-ink-muted)]'
                    : row.valueA.isNegative && (row.key === 'marginPerUnit' || row.key === 'marginRatePercent')
                      ? 'text-[var(--cs-danger)]'
                      : 'text-[var(--cs-ink)]'
                "
              >
                {{ row.valueA.formatted }}
              </dd>
            </div>
            <div class="flex items-baseline justify-between gap-3">
              <dt class="text-[var(--cs-ink-muted)]">Scénario B</dt>
              <dd
                class="cs-num font-medium"
                :class="
                  row.valueB.status !== 'value'
                    ? 'font-sans text-[var(--cs-ink-muted)]'
                    : row.valueB.isNegative && (row.key === 'marginPerUnit' || row.key === 'marginRatePercent')
                      ? 'text-[var(--cs-danger)]'
                      : 'text-[var(--cs-ink)]'
                "
              >
                {{ row.valueB.formatted }}
              </dd>
            </div>
            <div class="flex items-baseline justify-between gap-3 border-t border-[var(--cs-border)] pt-1.5">
              <dt class="font-medium text-[var(--cs-ink-secondary)]">Écart (B − A)</dt>
              <dd
                class="cs-num font-semibold"
                :class="
                  row.delta.status !== 'value'
                    ? 'font-sans font-normal text-[var(--cs-ink-muted)]'
                    : deltaToneClass(row.key, row.delta.isNegative, row.delta.status)
                "
              >
                {{ row.delta.formatted }}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </template>
  </section>
</template>
