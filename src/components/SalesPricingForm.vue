<script setup lang="ts">
import { currencySymbol } from '../core/calculator';
import type {
  CurrencyCode,
  SalesInput,
  SalesResult,
  ScenarioId,
} from '../core/types';

interface Props {
  scenarioId: ScenarioId;
  modelValue: SalesInput;
  salesResult: SalesResult;
  currency: CurrencyCode;
}

const props = defineProps<Props>();
const sym = () => currencySymbol(props.currency);
</script>

<template>
  <section id="vente-marge" aria-labelledby="sales-heading" class="scroll-mt-24 space-y-4">
    <div class="border-b border-[var(--cs-border)] pb-2.5">
      <h2
        id="sales-heading"
        class="cs-heading text-lg font-semibold text-[var(--cs-ink)]"
      >
        Vente, frais commerciaux et marge cible (HT)
      </h2>
      <p class="mt-1 text-[13px] leading-relaxed text-[var(--cs-ink-muted)]">
        Champs facultatifs. La commission et les frais fixes sont déduits à la vente par unité vendue.
      </p>
    </div>

    <div
      v-if="salesResult.targetPriceRateConflict && salesResult.targetPriceError"
      role="alert"
      class="rounded-[var(--cs-radius-sm)] border border-[#FECACA] bg-[var(--cs-danger-bg)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--cs-danger)]"
    >
      {{ salesResult.targetPriceError }}
    </div>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <label
          :for="`sales-price-${scenarioId}`"
          class="block text-sm font-medium text-[var(--cs-ink)]"
        >
          Prix de vente HT <span class="font-normal text-[var(--cs-ink-muted)]">({{ sym() }}/u.)</span>
        </label>
        <input
          :id="`sales-price-${scenarioId}`"
          v-model="modelValue.sellingPriceHt"
          type="text"
          inputmode="decimal"
          placeholder="Facultatif"
          :aria-invalid="Boolean(salesResult.errors.sellingPriceHt)"
          class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
          :class="
            salesResult.errors.sellingPriceHt
              ? 'border-[var(--cs-danger)]'
              : 'border-[var(--cs-border-strong)]'
          "
        />
        <p v-if="salesResult.errors.sellingPriceHt" class="mt-1 text-xs text-[var(--cs-danger)]">
          {{ salesResult.errors.sellingPriceHt }}
        </p>
      </div>

      <div>
        <label
          :for="`sales-target-${scenarioId}`"
          class="block text-sm font-medium text-[var(--cs-ink)]"
        >
          Marge cible <span class="font-normal text-[var(--cs-ink-muted)]">(% PV HT)</span>
        </label>
        <input
          :id="`sales-target-${scenarioId}`"
          v-model="modelValue.targetMarginPercent"
          type="text"
          inputmode="decimal"
          placeholder="Facultatif"
          :aria-invalid="Boolean(salesResult.errors.targetMarginPercent || salesResult.targetPriceRateConflict)"
          class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
          :class="
            salesResult.errors.targetMarginPercent || salesResult.targetPriceRateConflict
              ? 'border-[var(--cs-danger)]'
              : 'border-[var(--cs-border-strong)]'
          "
        />
        <p v-if="salesResult.errors.targetMarginPercent" class="mt-1 text-xs text-[var(--cs-danger)]">
          {{ salesResult.errors.targetMarginPercent }}
        </p>
      </div>

      <div>
        <label
          :for="`sales-comm-${scenarioId}`"
          class="block text-sm font-medium text-[var(--cs-ink)]"
        >
          Commission <span class="font-normal text-[var(--cs-ink-muted)]">(% PV HT)</span>
        </label>
        <input
          :id="`sales-comm-${scenarioId}`"
          v-model="modelValue.commissionPercent"
          type="text"
          inputmode="decimal"
          placeholder="0"
          :aria-invalid="Boolean(salesResult.errors.commissionPercent || salesResult.targetPriceRateConflict)"
          class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
          :class="
            salesResult.errors.commissionPercent || salesResult.targetPriceRateConflict
              ? 'border-[var(--cs-danger)]'
              : 'border-[var(--cs-border-strong)]'
          "
        />
        <p v-if="salesResult.errors.commissionPercent" class="mt-1 text-xs text-[var(--cs-danger)]">
          {{ salesResult.errors.commissionPercent }}
        </p>
      </div>

      <div>
        <label
          :for="`sales-fixed-${scenarioId}`"
          class="block text-sm font-medium text-[var(--cs-ink)]"
        >
          Frais fixes / vente <span class="font-normal text-[var(--cs-ink-muted)]">({{ sym() }}/u.)</span>
        </label>
        <input
          :id="`sales-fixed-${scenarioId}`"
          v-model="modelValue.fixedFeePerUnit"
          type="text"
          inputmode="decimal"
          placeholder="0"
          :aria-invalid="Boolean(salesResult.errors.fixedFeePerUnit)"
          class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
          :class="
            salesResult.errors.fixedFeePerUnit
              ? 'border-[var(--cs-danger)]'
              : 'border-[var(--cs-border-strong)]'
          "
        />
        <p v-if="salesResult.errors.fixedFeePerUnit" class="mt-1 text-xs text-[var(--cs-danger)]">
          {{ salesResult.errors.fixedFeePerUnit }}
        </p>
      </div>
    </div>
  </section>
</template>
