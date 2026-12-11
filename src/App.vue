<script setup lang="ts">
import { computed, ref } from 'vue';
import { Copy, RotateCcw, Sparkles } from 'lucide-vue-next';
import AppHeader from './components/AppHeader.vue';
import CommercantForm from './components/CommercantForm.vue';
import ComparisonPanel from './components/ComparisonPanel.vue';
import FabricantForm from './components/FabricantForm.vue';
import ResultsSummary from './components/ResultsSummary.vue';
import SalesPricingForm from './components/SalesPricingForm.vue';
import TutorialSection from './components/TutorialSection.vue';
import { CURRENCY_META, evaluateScenario } from './core/calculator';
import { buildCsvExport } from './core/csvExport';
import {
  PRESET_BUNDLES,
  cloneScenarioToId,
  createEmptyCommercant,
  createEmptyFabricant,
  createModeExample,
} from './core/presets';
import type { CurrencyCode, ScenarioId, ScenarioInput, ScenarioMode } from './core/types';

interface Props {
  embedded?: boolean;
}

withDefaults(defineProps<Props>(), {
  embedded: false,
});

// Pure in-memory session state (no localStorage, no server transmission)
const currency = ref<CurrencyCode>('MAD');
const activeScenarioId = ref<ScenarioId>('A');
const hasScenarioB = ref<boolean>(false);

const scenarioA = ref<ScenarioInput>(createEmptyFabricant('A', 'Scénario A'));
const scenarioB = ref<ScenarioInput>(createEmptyCommercant('B', 'Scénario B'));

const selectedPresetId = ref<string>('');
const notice = ref<string | null>(null);

const evalA = computed(() => evaluateScenario(scenarioA.value));
const evalB = computed(() => evaluateScenario(scenarioB.value));

const activeScenario = computed<ScenarioInput>(() =>
  activeScenarioId.value === 'A' ? scenarioA.value : scenarioB.value,
);

const activeEval = computed(() =>
  activeScenarioId.value === 'A' ? evalA.value : evalB.value,
);

let noticeTimer: number | undefined;
function showNotice(text: string) {
  notice.value = text;
  window.clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => {
    notice.value = null;
  }, 4000);
}

function setMode(mode: ScenarioMode) {
  activeScenario.value.mode = mode;
}

function enableScenarioB() {
  hasScenarioB.value = true;
  activeScenarioId.value = 'B';
}

function duplicateAToB() {
  scenarioB.value = cloneScenarioToId(scenarioA.value, 'B', '(B)');
  hasScenarioB.value = true;
  activeScenarioId.value = 'B';
  showNotice('Scénario A dupliqué dans B. Modifiez vos hypothèses pour comparer.');
}

function disableScenarioB() {
  hasScenarioB.value = false;
  activeScenarioId.value = 'A';
}

function loadModeExample(forcedMode?: ScenarioMode) {
  const targetId = activeScenarioId.value;
  const targetMode = forcedMode ?? activeScenario.value.mode;
  const example = createModeExample(targetId, targetMode);
  if (targetId === 'A') {
    scenarioA.value = example;
  } else {
    scenarioB.value = example;
  }
  showNotice(
    targetMode === 'fabricant'
      ? `Exemple Fabricant chargé dans le scénario ${targetId}.`
      : `Exemple Commerçant chargé dans le scénario ${targetId}.`,
  );
}

function loadPreset(presetId: string) {
  const bundle = PRESET_BUNDLES.find((item) => item.id === presetId);
  if (!bundle) return;
  scenarioA.value = cloneScenarioToId(bundle.scenarioA, 'A');
  scenarioA.value.name = bundle.scenarioA.name;
  if (bundle.enableB && bundle.scenarioB) {
    scenarioB.value = cloneScenarioToId(bundle.scenarioB, 'B');
    scenarioB.value.name = bundle.scenarioB.name;
    hasScenarioB.value = true;
  } else {
    hasScenarioB.value = false;
  }
  activeScenarioId.value = 'A';
  selectedPresetId.value = '';
  showNotice(`Exemple chargé : ${bundle.label}.`);
}

function resetAll() {
  scenarioA.value = createEmptyFabricant('A', 'Scénario A');
  scenarioB.value = createEmptyCommercant('B', 'Scénario B');
  hasScenarioB.value = false;
  activeScenarioId.value = 'A';
  showNotice('Saisies réinitialisées.');
}

function exportCsv() {
  const csv = buildCsvExport({
    currency: currency.value,
    inputA: scenarioA.value,
    evalA: evalA.value,
    includeB: hasScenarioB.value,
    inputB: scenarioB.value,
    evalB: evalB.value,
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const suffix = hasScenarioB.value ? 'A-et-B' : 'A';
  link.href = url;
  link.download = `cosmecout-${suffix}-${currency.value.toLowerCase()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showNotice('Export CSV généré (UTF-8 avec BOM, séparateur point-virgule).');
}

const currencyOptions = Object.values(CURRENCY_META);
</script>

<template>
  <div class="cosmecout-root min-h-screen">
    <AppHeader
      :embedded="embedded"
      :has-scenario-b="hasScenarioB"
      @export-csv="exportCsv"
    />

    <!-- Barre de contrôle du poste de chiffrage -->
    <section
      aria-label="Paramètres généraux de la session"
      class="no-print border-b border-[var(--cs-border)] bg-[var(--cs-surface)]"
    >
      <div
        class="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8"
      >
        <!-- Sélecteur Scénario A / B + Dupliquer -->
        <div class="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label="Sélection du scénario"
            class="inline-flex items-center rounded-[var(--cs-radius-sm)] bg-[var(--cs-surface-subtle)] p-1"
          >
            <button
              type="button"
              role="tab"
              :aria-selected="activeScenarioId === 'A'"
              class="min-h-9 rounded-[5px] px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-brand)] cursor-pointer"
              :class="
                activeScenarioId === 'A'
                  ? 'bg-[var(--cs-surface)] text-[var(--cs-ink)] shadow-xs'
                  : 'text-[var(--cs-ink-secondary)] hover:text-[var(--cs-ink)]'
              "
              @click="activeScenarioId = 'A'"
            >
              Scénario A · {{ scenarioA.mode === 'fabricant' ? 'Fabricant' : 'Commerçant' }}
            </button>

            <button
              v-if="hasScenarioB"
              type="button"
              role="tab"
              :aria-selected="activeScenarioId === 'B'"
              class="min-h-9 rounded-[5px] px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-brand)] cursor-pointer"
              :class="
                activeScenarioId === 'B'
                  ? 'bg-[var(--cs-surface)] text-[var(--cs-ink)] shadow-xs'
                  : 'text-[var(--cs-ink-secondary)] hover:text-[var(--cs-ink)]'
              "
              @click="activeScenarioId = 'B'"
            >
              Scénario B · {{ scenarioB.mode === 'fabricant' ? 'Fabricant' : 'Commerçant' }}
            </button>

            <button
              v-else
              type="button"
              class="min-h-9 rounded-[5px] px-3 py-1.5 text-xs font-medium text-[var(--cs-brand)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--cs-surface)]/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-brand)] cursor-pointer"
              @click="enableScenarioB"
            >
              + Activer B
            </button>
          </div>

          <button
            type="button"
            class="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--cs-radius-sm)] border border-[var(--cs-border-strong)] bg-[var(--cs-surface)] px-3 py-1.5 text-xs font-medium text-[var(--cs-ink)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--cs-surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-brand)] cursor-pointer"
            @click="duplicateAToB"
          >
            <Copy class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Dupliquer A dans B</span>
          </button>
        </div>

          <!-- Devise, Exemples comparatifs, Réinitialiser -->
        <div class="flex flex-wrap items-center gap-2.5">
          <!-- Sélecteur devise commune -->
          <div class="flex items-center gap-2">
            <label
              for="currency-select"
              class="text-[13px] font-medium text-[var(--cs-ink-secondary)] whitespace-nowrap"
            >
              Devise HT
            </label>
            <select
              id="currency-select"
              v-model="currency"
              class="min-h-9 rounded-[var(--cs-radius-sm)] border border-[var(--cs-border-strong)] bg-[var(--cs-surface)] px-2.5 py-1.5 text-[13px] font-semibold text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
            >
              <option
                v-for="opt in currencyOptions"
                :key="opt.code"
                :value="opt.code"
              >
                {{ opt.label }}
              </option>
            </select>
          </div>

          <!-- Charger un jeu comparatif A/B -->
          <div class="flex items-center gap-1.5">
            <label for="preset-select" class="sr-only">Charger un exemple comparatif</label>
            <div class="relative flex items-center">
              <Sparkles
                class="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--cs-brand)]"
                aria-hidden="true"
              />
              <select
                id="preset-select"
                :value="selectedPresetId"
                class="min-h-9 rounded-[var(--cs-radius-sm)] border border-[var(--cs-border-strong)] bg-[var(--cs-surface)] py-1.5 pl-8 pr-3 text-[13px] font-medium text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
                @change="loadPreset(($event.target as HTMLSelectElement).value)"
              >
                <option value="" disabled>Exemples A / B…</option>
                <option
                  v-for="preset in PRESET_BUNDLES"
                  :key="preset.id"
                  :value="preset.id"
                >
                  {{ preset.label }}
                </option>
              </select>
            </div>
          </div>

          <button
            type="button"
            class="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--cs-radius-sm)] px-2.5 py-1.5 text-[13px] font-medium text-[var(--cs-ink-secondary)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--cs-surface-subtle)] hover:text-[var(--cs-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-brand)] cursor-pointer"
            @click="resetAll"
          >
            <RotateCcw class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Réinitialiser</span>
          </button>
        </div>
      </div>

      <div
        v-if="notice"
        role="status"
        class="border-t border-[var(--cs-border)] bg-[var(--cs-brand-soft)] px-4 py-2 sm:px-6 lg:px-8"
      >
        <p class="mx-auto max-w-[1320px] text-[13px] font-medium text-[var(--cs-brand)]">
          {{ notice }}
        </p>
      </div>
    </section>

    <!-- Corps principal -->
    <main
      id="calculateur"
      class="scroll-mt-24 mx-auto max-w-[1320px] space-y-8 px-4 py-7 sm:px-6 sm:py-9 lg:px-8"
    >
      <!-- Intro concise + titre complet bien visible sous la navigation -->
      <div class="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 class="cs-heading text-2xl font-bold leading-tight tracking-tight text-[var(--cs-ink)] sm:text-3xl">
            Calculateur de coût de revient cosmétique et de marge
          </h1>
          <p class="mt-2 max-w-[70ch] text-sm leading-relaxed text-[var(--cs-ink-secondary)]">
            Chiffrez un lot à partir de sa formule (Fabricant) ou un achat à partir d’un devis (Commerçant), puis comparez vos scénarios HT sur des indicateurs identiques.
          </p>
        </div>

        <p class="text-[13px] text-[var(--cs-ink-muted)] lg:text-right">
          Calculs locaux dans le navigateur · Aucune donnée transmise ni stockée après actualisation
        </p>
      </div>

      <!-- Grille principale : Formulaire à gauche, Synthèse à droite sur ordinateur (en dessous sur mobile) -->
      <div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <!-- Colonne Formulaire -->
        <div
          class="space-y-8 rounded-[var(--cs-radius-lg)] border border-[var(--cs-border)] bg-[var(--cs-surface)] p-5 sm:p-6 lg:col-span-8"
        >
          <!-- En-tête du scénario actif : Nom + Sélecteur de Mode + Bouton Charger un exemple -->
          <div class="flex flex-col gap-4 border-b border-[var(--cs-border)] pb-5">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div class="flex-1">
                <label
                  :for="`scenario-name-${activeScenario.id}`"
                  class="block text-[13px] font-medium text-[var(--cs-ink-secondary)]"
                >
                  Nom du scénario {{ activeScenario.id }}
                </label>
                <input
                  :id="`scenario-name-${activeScenario.id}`"
                  v-model="activeScenario.name"
                  type="text"
                  class="mt-1 min-h-10 w-full rounded-[var(--cs-radius-sm)] border border-[var(--cs-border-strong)] bg-[var(--cs-surface)] px-3 py-2 text-sm font-medium text-[var(--cs-ink)] focus:border-[var(--cs-brand)] focus:outline-2 focus:outline-[var(--cs-brand)]/25"
                />
              </div>

              <div class="shrink-0">
                <span class="block text-[13px] font-medium text-[var(--cs-ink-secondary)]">
                  Mode du scénario {{ activeScenario.id }}
                </span>
                <div
                  role="group"
                  :aria-label="`Mode du scénario ${activeScenario.id}`"
                  class="mt-1 inline-flex items-center rounded-[var(--cs-radius-sm)] bg-[var(--cs-surface-subtle)] p-1"
                >
                  <button
                    type="button"
                    class="min-h-9 rounded-[5px] px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-brand)] cursor-pointer"
                    :class="
                      activeScenario.mode === 'fabricant'
                        ? 'bg-[var(--cs-brand)] text-white'
                        : 'text-[var(--cs-ink-secondary)] hover:text-[var(--cs-ink)]'
                    "
                    @click="setMode('fabricant')"
                  >
                    Fabricant (Formule)
                  </button>
                  <button
                    type="button"
                    class="min-h-9 rounded-[5px] px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-brand)] cursor-pointer"
                    :class="
                      activeScenario.mode === 'commercant'
                        ? 'bg-[var(--cs-brand)] text-white'
                        : 'text-[var(--cs-ink-secondary)] hover:text-[var(--cs-ink)]'
                    "
                    @click="setMode('commercant')"
                  >
                    Commerçant (Devis)
                  </button>
                </div>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 rounded-[var(--cs-radius-sm)] bg-[var(--cs-surface-subtle)]/75 px-3.5 py-2.5">
              <p class="text-[13px] text-[var(--cs-ink-secondary)]">
                Tester rapidement le mode
                <span class="font-semibold text-[var(--cs-ink)]">
                  {{ activeScenario.mode === 'fabricant' ? 'Fabricant' : 'Commerçant' }}
                </span>
                avec des valeurs fictives complètes.
              </p>
              <button
                type="button"
                class="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--cs-radius-sm)] border border-[var(--cs-brand)] bg-[var(--cs-surface)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--cs-brand)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--cs-brand-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-brand)] cursor-pointer"
                @click="loadModeExample()"
              >
                <Sparkles class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Charger un exemple</span>
              </button>
            </div>
          </div>

          <!-- Formulaire selon le mode -->
          <FabricantForm
            v-if="activeScenario.mode === 'fabricant'"
            :scenario-id="activeScenario.id"
            :model-value="activeScenario.fabricant"
            :evaluation="activeEval"
            :currency="currency"
          />

          <CommercantForm
            v-else
            :scenario-id="activeScenario.id"
            :model-value="activeScenario.commercant"
            :evaluation="activeEval"
            :currency="currency"
          />

          <!-- Bloc commun Vente & Marge -->
          <div class="border-t border-[var(--cs-border)] pt-6">
            <SalesPricingForm
              :scenario-id="activeScenario.id"
              :model-value="activeScenario.sales"
              :sales-result="activeEval.sales"
              :currency="currency"
            />
          </div>
        </div>

        <!-- Colonne Résultats (sticky sur ordinateur, sous le formulaire sur mobile) -->
        <div class="lg:sticky lg:top-20 lg:col-span-4">
          <ResultsSummary
            :scenario="activeScenario"
            :evaluation="activeEval"
            :currency="currency"
          />
        </div>
      </div>

      <!-- Comparaison A vs B -->
      <ComparisonPanel
        :scenario-a="scenarioA"
        :eval-a="evalA"
        :has-scenario-b="hasScenarioB"
        :scenario-b="scenarioB"
        :eval-b="evalB"
        :currency="currency"
        @enable-b="enableScenarioB"
        @duplicate-a-to-b="duplicateAToB"
        @disable-b="disableScenarioB"
        @select-scenario="activeScenarioId = $event"
      />

      <!-- Tutoriel interactif / Mode d'emploi -->
      <TutorialSection
        @try-fabricant="loadModeExample('fabricant')"
        @try-commercant="loadModeExample('commercant')"
        @try-comparison="loadPreset('fab-vs-mb')"
      />
    </main>

    <!-- Pied de page discret -->
    <footer
      v-if="!embedded"
      class="no-print mx-auto max-w-[1320px] px-4 pb-10 pt-2 sm:px-6 lg:px-8"
    >
      <div
        class="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--cs-border)] pt-5 text-xs text-[var(--cs-ink-muted)]"
      >
        <p>CosméCoût · Calculs exécutés localement en mémoire de session (sans serveur ni envoi de vos formules).</p>
        <button
          type="button"
          class="font-medium text-[var(--cs-brand)] underline underline-offset-4 hover:text-[var(--cs-brand-hover)] cursor-pointer"
          @click="exportCsv"
        >
          Exporter la synthèse en CSV
        </button>
      </div>
    </footer>
  </div>
</template>
