<script setup lang="ts">
import { computed } from 'vue';
import {
  formatMoney,
  formatPercent,
  formatWeightSmart,
} from '../core/calculator';
import { formatIntegerFrench, formatRationalFrench } from '../core/decimal';
import type {
  CurrencyCode,
  ScenarioEvaluation,
  ScenarioInput,
} from '../core/types';

interface Props {
  scenario: ScenarioInput;
  evaluation: ScenarioEvaluation;
  currency: CurrencyCode;
}

const props = defineProps<Props>();

const unitSourceLabel = computed(() => {
  if (props.evaluation.unitsSource === 'actual') {
    return 'Source : unités vendables réelles saisies';
  }
  if (props.evaluation.unitsSource === 'estimated') {
    return 'Source : estimation (masse nette ÷ contenance)';
  }
  if (props.evaluation.unitsSource === 'ordered_minus_unsellable') {
    return 'Source : quantité commandée − unités non vendables';
  }
  return null;
});

const sellingPriceIsEmpty = computed(() => props.scenario.sales.sellingPriceHt.trim() === '');
const targetMarginIsEmpty = computed(() => props.scenario.sales.targetMarginPercent.trim() === '');

const barSegments = computed(() => {
  const palette = ['#0F5C4D', '#2D7D6E', '#64746E', '#A3B2AC'];
  return props.evaluation.breakdown.map((item, idx) => {
    const pct = item.sharePercent
      ? Number(formatRationalFrench(item.sharePercent, 2, { asciiMinus: true, thousands: false }).replace(',', '.'))
      : 0;
    return {
      ...item,
      widthPercent: Math.max(0, Math.min(100, pct)),
      color: palette[idx % palette.length],
    };
  });
});
</script>

<template>
  <aside
    id="resultats"
    aria-labelledby="results-heading"
    class="scroll-mt-24 rounded-[var(--cs-radius-lg)] border border-[var(--cs-border)] bg-[var(--cs-surface)] p-5 sm:p-6"
  >
    <div class="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--cs-border)] pb-3.5">
      <div>
        <h2
          id="results-heading"
          class="cs-heading text-lg font-semibold text-[var(--cs-ink)]"
        >
          Synthèse — Scénario {{ scenario.id }}
        </h2>
        <p class="mt-0.5 text-[13px] text-[var(--cs-ink-muted)]">
          {{ scenario.mode === 'fabricant' ? 'Mode Fabricant' : 'Mode Commerçant' }} · Montants HT
        </p>
      </div>
      <span
        v-if="evaluation.isBelowMoqSimulation"
        class="text-[13px] font-semibold text-[var(--cs-warning)]"
      >
        Simulation
      </span>
    </div>

    <!-- Alerte MOQ Simulation -->
    <div
      v-if="evaluation.isBelowMoqSimulation && evaluation.moqWarning"
      role="status"
      class="mt-4 rounded-[var(--cs-radius-sm)] border border-[#FDE68A] bg-[var(--cs-warning-bg)] px-3.5 py-2.5 text-[13px] text-[var(--cs-warning)]"
    >
      <span class="font-semibold">Simulation :</span> {{ evaluation.moqWarning }}.
    </div>

    <!-- Alerte formule bloquante -->
    <div
      v-if="scenario.mode === 'fabricant' && !evaluation.isFormulaComplete"
      role="alert"
      class="mt-4 rounded-[var(--cs-radius-sm)] border border-[#FECACA] bg-[var(--cs-danger-bg)] px-3.5 py-2.5 text-[13px] text-[var(--cs-danger)]"
    >
      Formule incomplète : les coûts du lot et unitaires sont bloqués tant que le total ne vaut pas 100 %.
    </div>

    <!-- Alerte zéro unité vendable -->
    <div
      v-if="evaluation.isZeroSellableUnits"
      role="alert"
      class="mt-4 rounded-[var(--cs-radius-sm)] border border-[#FDE68A] bg-[var(--cs-warning-bg)] px-3.5 py-2.5 text-[13px] text-[var(--cs-warning)]"
    >
      Zéro unité vendable : le coût total reste valide, mais le coût unitaire, la marge et le prix cible ne peuvent pas être calculés.
    </div>

    <!-- Indicateurs principaux : Coût unitaire et Coût total en tête (visibles immédiatement après la saisie sur mobile) -->
    <div class="mt-5 space-y-4">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <!-- Coût unitaire HT -->
        <div class="rounded-[var(--cs-radius-md)] border border-[var(--cs-border)] bg-[var(--cs-surface-subtle)] p-4">
          <div class="flex items-baseline justify-between gap-2">
            <span class="text-[13px] font-semibold text-[var(--cs-ink-secondary)]">
              {{ scenario.mode === 'fabricant' ? 'Coût unitaire HT' : 'Coût rendu unitaire HT' }}
            </span>
            <span
              v-if="evaluation.isBelowMoqSimulation"
              class="text-xs font-semibold text-[var(--cs-warning)]"
            >
              Simulation
            </span>
          </div>
          <p class="cs-num mt-1.5 text-3xl font-semibold tracking-tight text-[var(--cs-ink)]">
            {{ evaluation.unitCost !== null ? formatMoney(evaluation.unitCost, currency) : 'Non calculable' }}
          </p>
        </div>

        <!-- Coût total du lot / commande HT -->
        <div class="rounded-[var(--cs-radius-md)] border border-[var(--cs-border)] bg-[var(--cs-surface-subtle)]/55 p-4">
          <p class="text-[13px] font-semibold text-[var(--cs-ink-secondary)]">
            {{ scenario.mode === 'fabricant' ? 'Coût total du lot HT' : 'Coût de la commande HT' }}
          </p>
          <p class="cs-num mt-1.5 text-2xl font-semibold tracking-tight text-[var(--cs-ink)]">
            {{ evaluation.totalCost !== null ? formatMoney(evaluation.totalCost, currency) : 'Non calculable' }}
          </p>
        </div>
      </div>

      <!-- Unités vendables et source -->
      <div class="rounded-[var(--cs-radius-md)] border border-[var(--cs-border)] px-4 py-3">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <span class="text-[13px] font-medium text-[var(--cs-ink-secondary)]">Unités vendables</span>
          <span class="cs-num text-base font-semibold text-[var(--cs-ink)]">
            {{
              evaluation.sellableUnits !== null
                ? `${formatIntegerFrench(evaluation.sellableUnits)} u.`
                : 'Non calculable'
            }}
          </span>
        </div>
        <p
          v-if="unitSourceLabel || (scenario.mode === 'fabricant' && evaluation.netMassGrams !== null)"
          class="mt-1 text-[13px] leading-snug text-[var(--cs-ink-muted)]"
        >
          <span v-if="unitSourceLabel">{{ unitSourceLabel }}</span>
          <span v-if="scenario.mode === 'fabricant' && evaluation.netMassGrams !== null">
            <span v-if="unitSourceLabel"> · </span>
            Masse nette : <span class="cs-num font-medium text-[var(--cs-ink-secondary)]">{{ formatWeightSmart(evaluation.netMassGrams) }}</span>
          </span>
        </p>
      </div>

      <!-- Marge et prix cible -->
      <div class="divide-y divide-[var(--cs-border)] rounded-[var(--cs-radius-md)] border border-[var(--cs-border)]">
        <!-- Marge par unité -->
        <div class="p-4">
          <div class="flex items-baseline justify-between gap-3">
            <span class="text-[13px] font-semibold text-[var(--cs-ink-secondary)]">
              Marge par unité HT
            </span>
            <span
              v-if="evaluation.sales.isNegativeMargin"
              class="text-[13px] font-semibold text-[var(--cs-danger)]"
            >
              Perte par vente
            </span>
          </div>

          <div class="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
            <p
              class="cs-num text-xl font-semibold"
              :class="
                evaluation.sales.marginPerUnit === null
                  ? 'text-[var(--cs-ink-muted)] text-sm font-normal'
                  : evaluation.sales.isNegativeMargin
                    ? 'text-[var(--cs-danger)]'
                    : 'text-[var(--cs-positive)]'
              "
            >
              <template v-if="evaluation.sales.marginPerUnit !== null">
                {{ formatMoney(evaluation.sales.marginPerUnit, currency) }}
              </template>
              <template v-else-if="sellingPriceIsEmpty && evaluation.unitCost !== null">
                À renseigner
              </template>
              <template v-else>
                Non calculable
              </template>
            </p>

            <p
              v-if="evaluation.sales.marginRatePercent !== null"
              class="cs-num text-base font-semibold"
              :class="
                evaluation.sales.isNegativeMargin
                  ? 'text-[var(--cs-danger)]'
                  : 'text-[var(--cs-positive)]'
              "
            >
              {{ formatPercent(evaluation.sales.marginRatePercent) }}
            </p>
          </div>

          <p
            v-if="evaluation.sales.commissionPerUnit !== null"
            class="mt-1.5 text-[13px] text-[var(--cs-ink-muted)]"
          >
            Commission déduite :
            <span class="cs-num font-medium text-[var(--cs-ink-secondary)]">
              {{ formatMoney(evaluation.sales.commissionPerUnit, currency) }}
            </span>
            / unité
          </p>
        </div>

        <!-- Prix cible HT -->
        <div class="p-4">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <span class="text-[13px] font-semibold text-[var(--cs-ink-secondary)]">
              Prix cible HT
            </span>
            <span class="text-xs text-[var(--cs-ink-muted)]">
              Arrondi au centime supérieur
            </span>
          </div>

          <div class="mt-1.5">
            <p
              v-if="evaluation.sales.targetPriceRateConflict && evaluation.sales.targetPriceError"
              class="text-[13px] font-medium text-[var(--cs-danger)]"
            >
              {{ evaluation.sales.targetPriceError }}
            </p>
            <p
              v-else-if="evaluation.sales.targetPriceAnyPositive"
              class="text-[13px] font-medium text-[var(--cs-brand)]"
            >
              Tout prix strictement positif satisfait la marge cible (coût unitaire et frais fixes à zéro).
            </p>
            <p
              v-else-if="evaluation.sales.targetPriceHt !== null"
              class="cs-num text-xl font-semibold text-[var(--cs-brand)]"
            >
              {{ formatMoney(evaluation.sales.targetPriceHt, currency) }}
            </p>
            <p
              v-else-if="targetMarginIsEmpty && evaluation.unitCost !== null"
              class="text-sm text-[var(--cs-ink-muted)]"
            >
              À renseigner
            </p>
            <p v-else class="text-sm text-[var(--cs-ink-muted)]">
              Non calculable
            </p>
          </div>
        </div>
      </div>

      <!-- Ventilation détaillée du coût (après les indicateurs clés) -->
      <div
        v-if="evaluation.breakdown.length > 0 && evaluation.totalCost !== null"
        class="pt-2"
      >
        <h3 class="text-[13px] font-semibold text-[var(--cs-ink-secondary)]">
          Ventilation détaillée du coût {{ scenario.mode === 'fabricant' ? 'du lot' : 'de la commande' }}
        </h3>

        <div
          class="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-[var(--cs-surface-subtle)]"
          aria-hidden="true"
        >
          <div
            v-for="seg in barSegments"
            :key="seg.label"
            :style="{ width: `${seg.widthPercent}%`, backgroundColor: seg.color }"
          />
        </div>

        <dl class="mt-3 space-y-2.5 text-[13px]">
          <div
            v-for="seg in barSegments"
            :key="seg.label"
            class="flex items-center justify-between gap-3"
          >
            <dt class="flex items-center gap-2 text-[var(--cs-ink-secondary)]">
              <span
                class="h-2 w-2 shrink-0 rounded-xs"
                :style="{ backgroundColor: seg.color }"
                aria-hidden="true"
              />
              <span>{{ seg.label }}</span>
            </dt>
            <dd class="cs-num flex items-center gap-2.5 text-right text-[var(--cs-ink)]">
              <span>{{ formatMoney(seg.amount, currency) }}</span>
              <span class="w-16 text-[var(--cs-ink-muted)]">
                {{ seg.sharePercent !== null ? formatPercent(seg.sharePercent) : '—' }}
              </span>
            </dd>
          </div>
        </dl>
      </div>
    </div>
  </aside>
</template>
