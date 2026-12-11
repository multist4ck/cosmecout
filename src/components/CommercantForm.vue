<script setup lang="ts">
import { currencySymbol } from '../core/calculator';
import type {
  CommercantInput,
  CurrencyCode,
  ScenarioEvaluation,
  ScenarioId,
} from '../core/types';

interface Props {
  scenarioId: ScenarioId;
  modelValue: CommercantInput;
  evaluation: ScenarioEvaluation;
  currency: CurrencyCode;
}

const props = defineProps<Props>();
const sym = () => currencySymbol(props.currency);
</script>

<template>
  <div class="space-y-8">
    <!-- 1. Devis fournisseur -->
    <section aria-labelledby="com-quote-heading" class="space-y-4">
      <div class="border-b border-[var(--cs-border)] pb-2.5">
        <h2
          id="com-quote-heading"
          class="cs-heading text-lg font-semibold text-[var(--cs-ink)]"
        >
          1. Données du devis fournisseur (HT)
        </h2>
        <p class="mt-1 text-[13px] leading-relaxed text-[var(--cs-ink-muted)]">
          Chiffrez un achat ou une commande marque blanche à partir des quantités et tarifs HT.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            :for="`com-qty-${scenarioId}`"
            class="block text-sm font-medium text-[var(--cs-ink)]"
          >
            Quantité commandée <span class="font-normal text-[var(--cs-ink-muted)]">(unités)</span>
          </label>
          <input
            :id="`com-qty-${scenarioId}`"
            v-model="modelValue.orderedQuantity"
            type="text"
            inputmode="numeric"
            placeholder="Ex. 500"
            :aria-invalid="Boolean(evaluation.errors.orderedQuantity)"
            class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
            :class="
              evaluation.errors.orderedQuantity
                ? 'border-[var(--cs-danger)]'
                : 'border-[var(--cs-border-strong)]'
            "
          />
          <p v-if="evaluation.errors.orderedQuantity" class="mt-1 text-xs text-[var(--cs-danger)]">
            {{ evaluation.errors.orderedQuantity }}
          </p>
        </div>

        <div>
          <label
            :for="`com-price-${scenarioId}`"
            class="block text-sm font-medium text-[var(--cs-ink)]"
          >
            Prix fournisseur HT <span class="font-normal text-[var(--cs-ink-muted)]">({{ sym() }}/u.)</span>
          </label>
          <input
            :id="`com-price-${scenarioId}`"
            v-model="modelValue.supplierUnitPrice"
            type="text"
            inputmode="decimal"
            placeholder="Ex. 20"
            :aria-invalid="Boolean(evaluation.errors.supplierUnitPrice)"
            class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
            :class="
              evaluation.errors.supplierUnitPrice
                ? 'border-[var(--cs-danger)]'
                : 'border-[var(--cs-border-strong)]'
            "
          />
          <p v-if="evaluation.errors.supplierUnitPrice" class="mt-1 text-xs text-[var(--cs-danger)]">
            {{ evaluation.errors.supplierUnitPrice }}
          </p>
        </div>

        <div>
          <label
            :for="`com-moq-${scenarioId}`"
            class="block text-sm font-medium text-[var(--cs-ink)]"
          >
            Minimum de commande <span class="font-normal text-[var(--cs-ink-muted)]">(facultatif)</span>
          </label>
          <input
            :id="`com-moq-${scenarioId}`"
            v-model="modelValue.minOrderQuantity"
            type="text"
            inputmode="numeric"
            placeholder="Ex. 500"
            :aria-invalid="Boolean(evaluation.errors.minOrderQuantity)"
            class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
            :class="
              evaluation.errors.minOrderQuantity
                ? 'border-[var(--cs-danger)]'
                : 'border-[var(--cs-border-strong)]'
            "
          />
          <p v-if="evaluation.errors.minOrderQuantity" class="mt-1 text-xs text-[var(--cs-danger)]">
            {{ evaluation.errors.minOrderQuantity }}
          </p>
          <p
            v-else-if="evaluation.isBelowMoqSimulation"
            class="mt-1 text-xs font-medium text-[var(--cs-warning)]"
          >
            Simulation · {{ evaluation.moqWarning }}
          </p>
        </div>

        <div>
          <label
            :for="`com-unsellable-${scenarioId}`"
            class="block text-sm font-medium text-[var(--cs-ink)]"
          >
            Unités non vendables <span class="font-normal text-[var(--cs-ink-muted)]">(rebut / casse)</span>
          </label>
          <input
            :id="`com-unsellable-${scenarioId}`"
            v-model="modelValue.unsellableUnits"
            type="text"
            inputmode="numeric"
            placeholder="0"
            :aria-invalid="Boolean(evaluation.errors.unsellableUnits)"
            class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
            :class="
              evaluation.errors.unsellableUnits
                ? 'border-[var(--cs-danger)]'
                : 'border-[var(--cs-border-strong)]'
            "
          />
          <p v-if="evaluation.errors.unsellableUnits" class="mt-1 text-xs text-[var(--cs-danger)]">
            {{ evaluation.errors.unsellableUnits }}
          </p>
          <p v-else class="mt-1 text-[13px] leading-snug text-[var(--cs-ink-muted)]">
            Entier de 0 à la quantité commandée (0 par défaut).
          </p>
        </div>
      </div>
    </section>

    <!-- 2. Frais annexes de commande -->
    <section aria-labelledby="com-fees-heading" class="space-y-4">
      <div class="border-b border-[var(--cs-border)] pb-2.5">
        <h2
          id="com-fees-heading"
          class="cs-heading text-lg font-semibold text-[var(--cs-ink)]"
        >
          2. Frais d’approche et préparation (HT pour la commande)
        </h2>
        <p class="mt-1 text-[13px] leading-relaxed text-[var(--cs-ink-muted)]">
          Montants totaux pour l’ensemble de la commande (0 par défaut).
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label
            :for="`com-transport-${scenarioId}`"
            class="block text-sm font-medium text-[var(--cs-ink)]"
          >
            Transport HT <span class="font-normal text-[var(--cs-ink-muted)]">({{ sym() }})</span>
          </label>
          <input
            :id="`com-transport-${scenarioId}`"
            v-model="modelValue.transportCost"
            type="text"
            inputmode="decimal"
            placeholder="0"
            :aria-invalid="Boolean(evaluation.errors.transportCost)"
            class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
            :class="
              evaluation.errors.transportCost
                ? 'border-[var(--cs-danger)]'
                : 'border-[var(--cs-border-strong)]'
            "
          />
          <p v-if="evaluation.errors.transportCost" class="mt-1 text-xs text-[var(--cs-danger)]">
            {{ evaluation.errors.transportCost }}
          </p>
        </div>

        <div>
          <label
            :for="`com-labeling-${scenarioId}`"
            class="block text-sm font-medium text-[var(--cs-ink)]"
          >
            Étiquetage HT <span class="font-normal text-[var(--cs-ink-muted)]">({{ sym() }})</span>
          </label>
          <input
            :id="`com-labeling-${scenarioId}`"
            v-model="modelValue.labelingCost"
            type="text"
            inputmode="decimal"
            placeholder="0"
            :aria-invalid="Boolean(evaluation.errors.labelingCost)"
            class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
            :class="
              evaluation.errors.labelingCost
                ? 'border-[var(--cs-danger)]'
                : 'border-[var(--cs-border-strong)]'
            "
          />
          <p v-if="evaluation.errors.labelingCost" class="mt-1 text-xs text-[var(--cs-danger)]">
            {{ evaluation.errors.labelingCost }}
          </p>
        </div>

        <div>
          <label
            :for="`com-other-${scenarioId}`"
            class="block text-sm font-medium text-[var(--cs-ink)]"
          >
            Autres frais HT <span class="font-normal text-[var(--cs-ink-muted)]">({{ sym() }})</span>
          </label>
          <input
            :id="`com-other-${scenarioId}`"
            v-model="modelValue.otherCosts"
            type="text"
            inputmode="decimal"
            placeholder="0"
            :aria-invalid="Boolean(evaluation.errors.otherCosts)"
            class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
            :class="
              evaluation.errors.otherCosts
                ? 'border-[var(--cs-danger)]'
                : 'border-[var(--cs-border-strong)]'
            "
          />
          <p v-if="evaluation.errors.otherCosts" class="mt-1 text-xs text-[var(--cs-danger)]">
            {{ evaluation.errors.otherCosts }}
          </p>
        </div>
      </div>
    </section>
  </div>
</template>
