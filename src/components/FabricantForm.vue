<script setup lang="ts">
import { Plus, Trash2 } from 'lucide-vue-next';
import {
  currencySymbol,
  formatFormulaPercent,
  formatMoney,
  formatWeightSmart,
} from '../core/calculator';
import { formatRationalFrench } from '../core/decimal';
import type {
  CurrencyCode,
  FabricantInput,
  ScenarioEvaluation,
  ScenarioId,
} from '../core/types';

interface Props {
  scenarioId: ScenarioId;
  modelValue: FabricantInput;
  evaluation: ScenarioEvaluation;
  currency: CurrencyCode;
}

const props = defineProps<Props>();

function addIngredient() {
  props.modelValue.ingredients.push({
    id: `${props.scenarioId}-ing-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: '',
    percentage: '',
    pricePerKg: '0',
  });
}

function removeIngredient(index: number) {
  if (props.modelValue.ingredients.length <= 1) return;
  props.modelValue.ingredients.splice(index, 1);
}

function completeToHundred(index: number) {
  const delta = props.evaluation.formulaDeltaPercent;
  const ing = props.modelValue.ingredients[index];
  if (!delta || !ing) return;

  const currentResult = props.evaluation.ingredients[index];
  const currentNum = currentResult?.partPercent;
  if (currentNum) {
    // Compute exact new percentage = current + delta
    const newNum = currentNum.num * delta.den + delta.num * currentNum.den;
    const newDen = currentNum.den * delta.den;
    if (newNum >= 0n) {
      ing.percentage = formatRationalFrench({ num: newNum, den: newDen }, 4, {
        thousands: false,
        trimTrailingZeros: true,
      });
    }
  } else if (delta.num >= 0n) {
    ing.percentage = formatRationalFrench(delta, 4, {
      thousands: false,
      trimTrailingZeros: true,
    });
  }
}

const sym = () => currencySymbol(props.currency);
</script>

<template>
  <div class="space-y-8">
    <!-- 1. Paramètres du lot -->
    <section aria-labelledby="fab-lot-heading" class="space-y-4">
      <div class="border-b border-[var(--cs-border)] pb-2.5">
        <h2
          id="fab-lot-heading"
          class="cs-heading text-lg font-semibold text-[var(--cs-ink)]"
        >
          1. Paramètres du lot
        </h2>
        <p class="mt-1 text-[13px] leading-relaxed text-[var(--cs-ink-muted)]">
          Les contenances sont exprimées en masse nette (g). Les volumes en mL sont hors périmètre.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <!-- Poids du lot brut -->
        <div>
          <label
            :for="`fab-weight-${scenarioId}`"
            class="block text-sm font-medium text-[var(--cs-ink)]"
          >
            Poids du lot brut
          </label>
          <div class="mt-1.5 flex items-stretch gap-2">
            <input
              :id="`fab-weight-${scenarioId}`"
              v-model="modelValue.batchWeight"
              type="text"
              inputmode="decimal"
              placeholder="Ex. 10"
              :aria-invalid="Boolean(evaluation.errors.batchWeight)"
              :aria-describedby="evaluation.errors.batchWeight ? `err-weight-${scenarioId}` : undefined"
              class="cs-num min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--cs-brand)]/25"
              :class="
                evaluation.errors.batchWeight
                  ? 'border-[var(--cs-danger)]'
                  : 'border-[var(--cs-border-strong)]'
              "
            />
            <select
              v-model="modelValue.batchWeightUnit"
              :aria-label="`Unité de poids du lot ${scenarioId}`"
              class="min-h-10 rounded-[var(--cs-radius-sm)] border border-[var(--cs-border-strong)] bg-[var(--cs-surface)] px-2.5 py-2 text-sm font-medium text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
            >
              <option value="kg">kg</option>
              <option value="g">g</option>
            </select>
          </div>
          <p
            v-if="evaluation.errors.batchWeight"
            :id="`err-weight-${scenarioId}`"
            class="mt-1 text-xs text-[var(--cs-danger)]"
          >
            {{ evaluation.errors.batchWeight }}
          </p>
        </div>

        <!-- Contenance par unité (g) -->
        <div>
          <label
            :for="`fab-content-${scenarioId}`"
            class="block text-sm font-medium text-[var(--cs-ink)]"
          >
            Contenance par unité <span class="font-normal text-[var(--cs-ink-muted)]">(g)</span>
          </label>
          <input
            :id="`fab-content-${scenarioId}`"
            v-model="modelValue.unitContentGrams"
            type="text"
            inputmode="decimal"
            placeholder="Ex. 100"
            :aria-invalid="Boolean(evaluation.errors.unitContentGrams)"
            :aria-describedby="evaluation.errors.unitContentGrams ? `err-content-${scenarioId}` : undefined"
            class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
            :class="
              evaluation.errors.unitContentGrams
                ? 'border-[var(--cs-danger)]'
                : 'border-[var(--cs-border-strong)]'
            "
          />
          <p
            v-if="evaluation.errors.unitContentGrams"
            :id="`err-content-${scenarioId}`"
            class="mt-1 text-xs text-[var(--cs-danger)]"
          >
            {{ evaluation.errors.unitContentGrams }}
          </p>
        </div>

        <!-- Pertes de production (%) -->
        <div>
          <label
            :for="`fab-loss-${scenarioId}`"
            class="block text-sm font-medium text-[var(--cs-ink)]"
          >
            Pertes de production <span class="font-normal text-[var(--cs-ink-muted)]">(%)</span>
          </label>
          <input
            :id="`fab-loss-${scenarioId}`"
            v-model="modelValue.lossPercent"
            type="text"
            inputmode="decimal"
            placeholder="0"
            :aria-invalid="Boolean(evaluation.errors.lossPercent)"
            :aria-describedby="evaluation.errors.lossPercent ? `err-loss-${scenarioId}` : `help-loss-${scenarioId}`"
            class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
            :class="
              evaluation.errors.lossPercent
                ? 'border-[var(--cs-danger)]'
                : 'border-[var(--cs-border-strong)]'
            "
          />
          <p
            v-if="evaluation.errors.lossPercent"
            :id="`err-loss-${scenarioId}`"
            class="mt-1 text-xs text-[var(--cs-danger)]"
          >
            {{ evaluation.errors.lossPercent }}
          </p>
          <p
            v-else
            :id="`help-loss-${scenarioId}`"
            class="mt-1 text-[13px] leading-snug text-[var(--cs-ink-muted)]"
          >
            De 0 inclus à 100 exclu. Réduit les unités vendables.
          </p>
        </div>

        <!-- Unités vendables réelles (facultatif) -->
        <div class="sm:col-span-2 lg:col-span-3">
          <label
            :for="`fab-actual-units-${scenarioId}`"
            class="block text-sm font-medium text-[var(--cs-ink)]"
          >
            Unités vendables réelles
            <span class="font-normal text-[var(--cs-ink-muted)]">(facultatif, après production)</span>
          </label>
          <div class="mt-1.5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              :id="`fab-actual-units-${scenarioId}`"
              v-model="modelValue.actualSellableUnits"
              type="text"
              inputmode="numeric"
              placeholder="Laisser vide pour utiliser l’estimation"
              :aria-invalid="Boolean(evaluation.errors.actualSellableUnits)"
              class="cs-num min-h-10 w-full sm:max-w-xs rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
              :class="
                evaluation.errors.actualSellableUnits
                  ? 'border-[var(--cs-danger)]'
                  : 'border-[var(--cs-border-strong)]'
              "
            />
            <span class="text-[13px] leading-snug text-[var(--cs-ink-muted)]">
              Case vide = estimation automatique ({{ evaluation.estimatedUnits !== null ? `${evaluation.estimatedUnits.toString()} u.` : '—' }}).
              Saisir 0 conserve le coût total et bloque le coût unitaire.
            </span>
          </div>
          <p
            v-if="evaluation.errors.actualSellableUnits"
            class="mt-1 text-xs text-[var(--cs-danger)]"
          >
            {{ evaluation.errors.actualSellableUnits }}
          </p>
        </div>
      </div>
    </section>

    <!-- 2. Formule (Ingrédients) -->
    <section aria-labelledby="fab-formula-heading" class="space-y-4">
      <div class="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--cs-border)] pb-2.5">
        <div>
          <h2
            id="fab-formula-heading"
            class="cs-heading text-lg font-semibold text-[var(--cs-ink)]"
          >
            2. Formule (matières premières HT)
          </h2>
          <p class="mt-1 text-[13px] leading-relaxed text-[var(--cs-ink-muted)]">
            Total exact requis : 100 % (jusqu’à 4 décimales par ingrédient).
          </p>
        </div>

        <div class="flex items-center gap-3 text-xs">
          <span
            class="cs-num font-semibold"
            :class="
              evaluation.isFormulaComplete
                ? 'text-[var(--cs-positive)]'
                : 'text-[var(--cs-danger)]'
            "
          >
            Total :
            {{
              evaluation.formulaTotalTenThousandths !== null
                ? `${formatFormulaPercent(evaluation.formulaTotalTenThousandths)} %`
                : 'Invalide'
            }}
          </span>

          <button
            type="button"
            class="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--cs-radius-sm)] border border-[var(--cs-border-strong)] bg-[var(--cs-surface)] px-3 py-1.5 text-xs font-medium text-[var(--cs-ink)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--cs-surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-brand)] cursor-pointer"
            @click="addIngredient"
          >
            <Plus class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Ajouter un ingrédient</span>
          </button>
        </div>
      </div>

      <!-- Alerte formule incomplète -->
      <div
        v-if="evaluation.errors.formula"
        role="alert"
        class="flex flex-wrap items-center justify-between gap-3 rounded-[var(--cs-radius-sm)] border border-[#FECACA] bg-[var(--cs-danger-bg)] px-3.5 py-2.5 text-xs text-[var(--cs-danger)]"
      >
        <span>{{ evaluation.errors.formula }} — Les résultats de coût sont bloqués tant que la somme ne vaut pas 100 %.</span>
        <button
          v-if="
            evaluation.formulaDeltaPercent !== null &&
            modelValue.ingredients.length > 0 &&
            evaluation.formulaDeltaPercent.num > 0n
          "
          type="button"
          class="font-semibold underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
          @click="completeToHundred(0)"
        >
          Compléter sur la 1re ligne (QSP 100 %)
        </button>
      </div>

      <!-- En-têtes colonnes sur ordinateur -->
      <div
        class="hidden md:grid md:grid-cols-12 md:gap-3 px-1 text-[13px] font-medium text-[var(--cs-ink-secondary)]"
      >
        <div class="col-span-4">Ingrédient / INCI</div>
        <div class="col-span-2 text-right">Part (%)</div>
        <div class="col-span-2 text-right">Prix HT ({{ sym() }}/kg)</div>
        <div class="col-span-2 text-right">Quantité</div>
        <div class="col-span-1 text-right">Coût HT</div>
        <div class="col-span-1 text-right">Action</div>
      </div>

      <!-- Lignes ingrédients (adaptatives ordinateur & mobile sans défilement horizontal) -->
      <div class="divide-y divide-[var(--cs-border)] rounded-[var(--cs-radius-md)] border border-[var(--cs-border)] bg-[var(--cs-surface)]">
        <div
          v-for="(ing, index) in modelValue.ingredients"
          :key="ing.id"
          class="grid grid-cols-1 gap-3 p-3.5 md:grid-cols-12 md:items-start md:gap-3 md:px-3 md:py-2.5"
        >
          <!-- Nom -->
          <div class="md:col-span-4">
            <label
              :for="`ing-name-${ing.id}`"
              class="mb-1 block text-xs font-medium text-[var(--cs-ink-muted)] md:sr-only"
            >
              Ingrédient {{ index + 1 }}
            </label>
            <input
              :id="`ing-name-${ing.id}`"
              v-model="ing.name"
              type="text"
              placeholder="Nom de l’ingrédient"
              class="min-h-10 w-full rounded-[var(--cs-radius-sm)] border border-[var(--cs-border-strong)] bg-[var(--cs-surface)] px-2.5 py-1.5 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
            />
          </div>

          <!-- Part % + Prix kg côte à côte sur mobile -->
          <div class="grid grid-cols-2 gap-3 md:col-span-4 md:grid-cols-4 md:gap-3">
            <div class="md:col-span-2">
              <label
                :for="`ing-part-${ing.id}`"
                class="mb-1 block text-xs font-medium text-[var(--cs-ink-muted)] md:sr-only"
              >
                Part (%)
              </label>
              <input
                :id="`ing-part-${ing.id}`"
                v-model="ing.percentage"
                type="text"
                inputmode="decimal"
                placeholder="0"
                :aria-invalid="Boolean(evaluation.ingredients[index]?.errors.percentage)"
                class="cs-num min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-2.5 py-1.5 text-right text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
                :class="
                  evaluation.ingredients[index]?.errors.percentage
                    ? 'border-[var(--cs-danger)]'
                    : 'border-[var(--cs-border-strong)]'
                "
              />
              <p
                v-if="evaluation.ingredients[index]?.errors.percentage"
                class="mt-1 text-xs text-[var(--cs-danger)]"
              >
                {{ evaluation.ingredients[index]?.errors.percentage }}
              </p>
            </div>

            <div class="md:col-span-2">
              <label
                :for="`ing-price-${ing.id}`"
                class="mb-1 block text-xs font-medium text-[var(--cs-ink-muted)] md:sr-only"
              >
                Prix HT ({{ sym() }}/kg)
              </label>
              <input
                :id="`ing-price-${ing.id}`"
                v-model="ing.pricePerKg"
                type="text"
                inputmode="decimal"
                placeholder="0"
                :aria-invalid="Boolean(evaluation.ingredients[index]?.errors.pricePerKg)"
                class="cs-num min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-2.5 py-1.5 text-right text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
                :class="
                  evaluation.ingredients[index]?.errors.pricePerKg
                    ? 'border-[var(--cs-danger)]'
                    : 'border-[var(--cs-border-strong)]'
                "
              />
              <p
                v-if="evaluation.ingredients[index]?.errors.pricePerKg"
                class="mt-1 text-xs text-[var(--cs-danger)]"
              >
                {{ evaluation.ingredients[index]?.errors.pricePerKg }}
              </p>
            </div>
          </div>

          <!-- Quantité calculée & Coût calculé & Supprimer -->
          <div class="flex items-center justify-between gap-3 pt-1 md:col-span-4 md:grid md:grid-cols-4 md:items-center md:pt-0">
            <div class="text-xs md:col-span-2 md:text-right">
              <span class="text-[var(--cs-ink-muted)] md:hidden">Qté : </span>
              <span class="cs-num font-medium text-[var(--cs-ink-secondary)]">
                {{
                  evaluation.ingredients[index]?.quantityGrams
                    ? formatWeightSmart(evaluation.ingredients[index]!.quantityGrams!)
                    : '—'
                }}
              </span>
            </div>

            <div class="text-xs md:col-span-1 md:text-right">
              <span class="text-[var(--cs-ink-muted)] md:hidden">Coût : </span>
              <span class="cs-num font-semibold text-[var(--cs-ink)]">
                {{
                  evaluation.ingredients[index]?.cost
                    ? formatMoney(evaluation.ingredients[index]!.cost!, currency)
                    : '—'
                }}
              </span>
            </div>

            <div class="md:col-span-1 md:text-right">
              <button
                type="button"
                :disabled="modelValue.ingredients.length <= 1"
                :aria-label="`Supprimer l’ingrédient ${ing.name || index + 1}`"
                class="inline-flex h-9 w-9 items-center justify-center rounded-[var(--cs-radius-sm)] text-[var(--cs-ink-muted)] transition-colors duration-150 hover:bg-[var(--cs-danger-bg)] hover:text-[var(--cs-danger)] disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[var(--cs-ink-muted)] cursor-pointer disabled:cursor-not-allowed"
                @click="removeIngredient(index)"
              >
                <Trash2 class="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. Emballages, main-d'œuvre et autres frais -->
    <section aria-labelledby="fab-costs-heading" class="space-y-4">
      <div class="border-b border-[var(--cs-border)] pb-2.5">
        <h2
          id="fab-costs-heading"
          class="cs-heading text-lg font-semibold text-[var(--cs-ink)]"
        >
          3. Emballages et frais du lot (HT)
        </h2>
        <p class="mt-1 text-[13px] leading-relaxed text-[var(--cs-ink-muted)]">
          Saisissez le nombre total d’emballages imputés au lot (rebuts inclus).
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            :for="`fab-pack-qty-${scenarioId}`"
            class="block text-sm font-medium text-[var(--cs-ink)]"
          >
            Emballages imputés <span class="font-normal text-[var(--cs-ink-muted)]">(u.)</span>
          </label>
          <input
            :id="`fab-pack-qty-${scenarioId}`"
            v-model="modelValue.packagingCount"
            type="text"
            inputmode="numeric"
            placeholder="0"
            :aria-invalid="Boolean(evaluation.errors.packagingCount)"
            class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
            :class="
              evaluation.errors.packagingCount
                ? 'border-[var(--cs-danger)]'
                : 'border-[var(--cs-border-strong)]'
            "
          />
          <p v-if="evaluation.errors.packagingCount" class="mt-1 text-xs text-[var(--cs-danger)]">
            {{ evaluation.errors.packagingCount }}
          </p>
        </div>

        <div>
          <label
            :for="`fab-pack-price-${scenarioId}`"
            class="block text-sm font-medium text-[var(--cs-ink)]"
          >
            Prix emballage HT <span class="font-normal text-[var(--cs-ink-muted)]">({{ sym() }}/u.)</span>
          </label>
          <input
            :id="`fab-pack-price-${scenarioId}`"
            v-model="modelValue.packagingUnitPrice"
            type="text"
            inputmode="decimal"
            placeholder="0"
            :aria-invalid="Boolean(evaluation.errors.packagingUnitPrice)"
            class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
            :class="
              evaluation.errors.packagingUnitPrice
                ? 'border-[var(--cs-danger)]'
                : 'border-[var(--cs-border-strong)]'
            "
          />
          <p v-if="evaluation.errors.packagingUnitPrice" class="mt-1 text-xs text-[var(--cs-danger)]">
            {{ evaluation.errors.packagingUnitPrice }}
          </p>
        </div>

        <div>
          <label
            :for="`fab-labor-${scenarioId}`"
            class="block text-sm font-medium text-[var(--cs-ink)]"
          >
            Main-d’œuvre HT <span class="font-normal text-[var(--cs-ink-muted)]">({{ sym() }}/lot)</span>
          </label>
          <input
            :id="`fab-labor-${scenarioId}`"
            v-model="modelValue.laborCost"
            type="text"
            inputmode="decimal"
            placeholder="0"
            :aria-invalid="Boolean(evaluation.errors.laborCost)"
            class="cs-num mt-1.5 min-h-10 w-full rounded-[var(--cs-radius-sm)] border bg-[var(--cs-surface)] px-3 py-2 text-sm text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
            :class="
              evaluation.errors.laborCost
                ? 'border-[var(--cs-danger)]'
                : 'border-[var(--cs-border-strong)]'
            "
          />
          <p v-if="evaluation.errors.laborCost" class="mt-1 text-xs text-[var(--cs-danger)]">
            {{ evaluation.errors.laborCost }}
          </p>
        </div>

        <div>
          <label
            :for="`fab-other-${scenarioId}`"
            class="block text-sm font-medium text-[var(--cs-ink)]"
          >
            Autres frais HT <span class="font-normal text-[var(--cs-ink-muted)]">({{ sym() }}/lot)</span>
          </label>
          <input
            :id="`fab-other-${scenarioId}`"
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
