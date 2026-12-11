<script setup lang="ts">
import { ref } from 'vue';
import { ArrowUp, BookOpen, Play } from 'lucide-vue-next';

type TutorialTab = 'parcours' | 'fabricant' | 'commercant' | 'marge-export';

const activeTab = ref<TutorialTab>('parcours');

const emit = defineEmits<{
  tryFabricant: [];
  tryCommercant: [];
  tryComparison: [];
}>();

const tabs: { id: TutorialTab; label: string }[] = [
  { id: 'parcours', label: 'Parcours rapide' },
  { id: 'fabricant', label: 'Mode Fabricant' },
  { id: 'commercant', label: 'Mode Commerçant' },
  { id: 'marge-export', label: 'Marge, A/B & CSV' },
];

const steps = [
  {
    num: '01.',
    title: 'Choisir le mode et la devise',
    body: 'Sélectionnez Fabricant (chiffrage d’un lot à partir d’une formule) ou Commerçant (chiffrage d’un achat sur devis). La devise commune (MAD / DH par défaut, EUR ou USD) change uniquement le libellé sans taux de change.',
  },
  {
    num: '02.',
    title: 'Saisir vos données ou charger un exemple',
    body: 'Renseignez les champs hors taxes (HT) en utilisant le point ou la virgule décimale. Pour découvrir l’outil en un clic, utilisez le bouton « Charger un exemple » en haut du formulaire.',
  },
  {
    num: '03.',
    title: 'Lire le coût unitaire et le budget total',
    body: 'Le panneau Synthèse affiche immédiatement le coût unitaire HT, le coût total du lot ou de la commande, les unités vendables (avec leur source) et la ventilation détaillée des postes.',
  },
  {
    num: '04.',
    title: 'Simuler prix de vente et marge cible',
    body: 'Renseignez librement un prix de vente HT et/ou une marge cible, ainsi qu’une commission (%) et des frais fixes par unité vendue. Le prix cible est arrondi au centime supérieur pour garantir la marge souhaitée.',
  },
  {
    num: '05.',
    title: 'Comparer A / B et exporter en CSV',
    body: 'Cliquez sur « Dupliquer A dans B » pour tester une autre taille de lot, un autre fournisseur ou une fabrication face à une marque blanche, puis téléchargez le fichier CSV complet pour archiver vos chiffres.',
  },
];

function scrollToCalculator() {
  document.getElementById('calculateur')?.scrollIntoView({ behavior: 'smooth' });
}

function handleTryFabricant() {
  emit('tryFabricant');
  scrollToCalculator();
}

function handleTryCommercant() {
  emit('tryCommercant');
  scrollToCalculator();
}

function handleTryComparison() {
  emit('tryComparison');
  scrollToCalculator();
}
</script>

<template>
  <section
    id="tutoriel"
    aria-labelledby="tutorial-heading"
    class="no-print scroll-mt-24 rounded-[var(--cs-radius-lg)] border border-[var(--cs-border)] bg-[var(--cs-surface)] p-5 sm:p-6"
  >
    <div class="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--cs-border)] pb-4">
      <div>
        <div class="flex items-center gap-2 text-[13px] font-semibold text-[var(--cs-brand)]">
          <BookOpen class="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Mode d’emploi</span>
        </div>
        <h2
          id="tutorial-heading"
          class="cs-heading mt-1 text-xl font-semibold text-[var(--cs-ink)]"
        >
          Comment utiliser CosméCoût
        </h2>
        <p class="mt-1 text-[13px] leading-relaxed text-[var(--cs-ink-muted)]">
          Suivez ce guide pas à pas pour chiffrer un lot, vérifier un devis fournisseur ou comparer deux scénarios.
        </p>
      </div>

      <button
        type="button"
        class="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--cs-radius-sm)] border border-[var(--cs-border-strong)] bg-[var(--cs-surface)] px-3 py-1.5 text-[13px] font-medium text-[var(--cs-ink-secondary)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--cs-surface-subtle)] hover:text-[var(--cs-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-brand)] cursor-pointer"
        @click="scrollToCalculator"
      >
        <ArrowUp class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Retour au calculateur</span>
      </button>
    </div>

    <!-- Onglets du guide -->
    <div
      role="tablist"
      aria-label="Rubriques du mode d’emploi"
      class="mt-5 flex flex-wrap items-center gap-1.5 rounded-[var(--cs-radius-sm)] bg-[var(--cs-surface-subtle)] p-1"
    >
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        role="tab"
        :aria-selected="activeTab === tab.id"
        class="min-h-9 rounded-[5px] px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cs-brand)] cursor-pointer"
        :class="
          activeTab === tab.id
            ? 'bg-[var(--cs-surface)] text-[var(--cs-ink)] shadow-xs'
            : 'text-[var(--cs-ink-secondary)] hover:text-[var(--cs-ink)]'
        "
        @click="activeTab = tab.id"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- Onglet 1 : Parcours en 5 étapes -->
    <div v-if="activeTab === 'parcours'" class="mt-6 space-y-6">
      <ol class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
        <li
          v-for="step in steps"
          :key="step.num"
          class="flex flex-col justify-between rounded-[var(--cs-radius-md)] border border-[var(--cs-border)] p-4"
        >
          <div>
            <p class="cs-num text-xs font-semibold text-[var(--cs-brand)]">
              {{ step.num }}
            </p>
            <h3 class="mt-1.5 text-sm font-semibold text-[var(--cs-ink)]">
              {{ step.title }}
            </h3>
            <p class="mt-2 text-[13px] leading-relaxed text-[var(--cs-ink-secondary)]">
              {{ step.body }}
            </p>
          </div>
        </li>
      </ol>

      <div class="flex flex-wrap items-center justify-between gap-3 rounded-[var(--cs-radius-md)] bg-[var(--cs-surface-subtle)] p-4">
        <p class="text-[13px] text-[var(--cs-ink-secondary)]">
          Prêt à tester directement avec des chiffres complets ? Chargez un scénario guidé dans le calculateur :
        </p>
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--cs-radius-sm)] bg-[var(--cs-brand)] px-3.5 py-1.5 text-[13px] font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--cs-brand-hover)] cursor-pointer"
            @click="handleTryFabricant"
          >
            <Play class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Essayer en Fabricant</span>
          </button>
          <button
            type="button"
            class="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--cs-radius-sm)] border border-[var(--cs-brand)] bg-[var(--cs-surface)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--cs-brand)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[var(--cs-brand-soft)] cursor-pointer"
            @click="handleTryCommercant"
          >
            <Play class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Essayer en Commerçant</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Onglet 2 : Mode Fabricant -->
    <div v-else-if="activeTab === 'fabricant'" class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div class="space-y-4 lg:col-span-7">
        <h3 class="text-base font-semibold text-[var(--cs-ink)]">
          Chiffrer un lot à partir de votre formule
        </h3>
        <ul class="space-y-3 text-[13px] leading-relaxed text-[var(--cs-ink-secondary)]">
          <li>
            <strong class="text-[var(--cs-ink)]">Poids du lot brut (g ou kg) :</strong>
            saisissez la masse totale préparée. Les matières premières sont toujours chiffrées sur ce poids brut.
          </li>
          <li>
            <strong class="text-[var(--cs-ink)]">Formule à 100 % exacts :</strong>
            ajoutez vos ingrédients avec leur pourcentage massique (jusqu’à 4 décimales) et leur prix HT au kg. Si le total diffère de 100 %, le calcul de coût est bloqué et un bouton « QSP 100 % » permet d’ajuster la première ligne.
          </li>
          <li>
            <strong class="text-[var(--cs-ink)]">Pertes et unités vendables :</strong>
            les pertes de production réduisent la masse nette conditionnable (<span class="cs-num">masse_nette = poids_brut × (1 − pertes)</span>), divisée par la contenance en grammes pour estimer le nombre d’unités. Si vous saisissez un nombre d’unités réelles après fabrication, il remplace l’estimation (y compris <span class="cs-num">0</span>, qui conserve le coût du lot mais rend le coût unitaire non calculable).
          </li>
          <li>
            <strong class="text-[var(--cs-ink)]">Emballages et frais de lot :</strong>
            indiquez le nombre total d’emballages imputés au lot (rebuts inclus), la main-d’œuvre et les autres frais HT du lot.
          </li>
        </ul>
      </div>

      <div class="rounded-[var(--cs-radius-md)] border border-[var(--cs-border)] bg-[var(--cs-surface-subtle)]/60 p-4 lg:col-span-5">
        <h4 class="text-sm font-semibold text-[var(--cs-ink)]">
          Exemple chiffré — Lot de 10 kg
        </h4>
        <dl class="mt-3 space-y-2 text-[13px] text-[var(--cs-ink-secondary)]">
          <div class="flex justify-between gap-3">
            <dt>Formule (5 % + 95 % à 80 DH/kg)</dt>
            <dd class="cs-num font-medium text-[var(--cs-ink)]">800,00 DH</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt>100 emballages × 2,00 DH</dt>
            <dd class="cs-num font-medium text-[var(--cs-ink)]">200,00 DH</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt>Main-d’œuvre + autres frais</dt>
            <dd class="cs-num font-medium text-[var(--cs-ink)]">140,00 DH</dd>
          </div>
          <div class="flex justify-between gap-3 border-t border-[var(--cs-border)] pt-2">
            <dt class="font-semibold text-[var(--cs-ink)]">Coût du lot HT</dt>
            <dd class="cs-num font-semibold text-[var(--cs-ink)]">1 140,00 DH</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt>Pots vendables (pertes 5 %, pot 100 g)</dt>
            <dd class="cs-num font-medium text-[var(--cs-ink)]">95 pots</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="font-semibold text-[var(--cs-brand)]">Coût unitaire HT</dt>
            <dd class="cs-num font-semibold text-[var(--cs-brand)]">12,00 DH / pot</dd>
          </div>
        </dl>

        <button
          type="button"
          class="mt-4 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-[var(--cs-radius-sm)] bg-[var(--cs-brand)] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[var(--cs-brand-hover)] cursor-pointer"
          @click="handleTryFabricant"
        >
          <Play class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Charger un exemple Fabricant</span>
        </button>
      </div>
    </div>

    <!-- Onglet 3 : Mode Commerçant -->
    <div v-else-if="activeTab === 'commercant'" class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div class="space-y-4 lg:col-span-7">
        <h3 class="text-base font-semibold text-[var(--cs-ink)]">
          Chiffrer un achat à partir d’un devis fournisseur
        </h3>
        <ul class="space-y-3 text-[13px] leading-relaxed text-[var(--cs-ink-secondary)]">
          <li>
            <strong class="text-[var(--cs-ink)]">Quantité commandée et prix fournisseur HT :</strong>
            saisissez un entier strictement positif et le tarif unitaire HT du devis.
          </li>
          <li>
            <strong class="text-[var(--cs-ink)]">Minimum de commande (MOQ) :</strong>
            champ facultatif. Si la quantité saisie est inférieure au minimum fournisseur, le calcul reste affiché mais signalé comme <strong>Simulation</strong>.
          </li>
          <li>
            <strong class="text-[var(--cs-ink)]">Unités non vendables :</strong>
            saisissez les casses, échantillons ou rebuts (de 0 à la quantité commandée). Le coût total reste réparti sur les seules unités vendables.
          </li>
          <li>
            <strong class="text-[var(--cs-ink)]">Frais d’approche HT :</strong>
            transport, étiquetage et autres frais de la commande s’ajoutent au coût d’achat pour obtenir le coût rendu unitaire HT.
          </li>
        </ul>
      </div>

      <div class="rounded-[var(--cs-radius-md)] border border-[var(--cs-border)] bg-[var(--cs-surface-subtle)]/60 p-4 lg:col-span-5">
        <h4 class="text-sm font-semibold text-[var(--cs-ink)]">
          Exemple chiffré — Devis 500 unités
        </h4>
        <dl class="mt-3 space-y-2 text-[13px] text-[var(--cs-ink-secondary)]">
          <div class="flex justify-between gap-3">
            <dt>500 unités × 20,00 DH HT</dt>
            <dd class="cs-num font-medium text-[var(--cs-ink)]">10 000,00 DH</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt>Transport (600 DH) + étiquetage (600 DH)</dt>
            <dd class="cs-num font-medium text-[var(--cs-ink)]">1 200,00 DH</dd>
          </div>
          <div class="flex justify-between gap-3 border-t border-[var(--cs-border)] pt-2">
            <dt class="font-semibold text-[var(--cs-ink)]">Coût rendu unitaire HT (500 u.)</dt>
            <dd class="cs-num font-semibold text-[var(--cs-ink)]">22,40 DH</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt>Marge à 40 DH HT (commission 10 %)</dt>
            <dd class="cs-num font-semibold text-[var(--cs-positive)]">13,60 DH (34,00 %)</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="font-semibold text-[var(--cs-brand)]">Prix cible HT (marge cible 40 %)</dt>
            <dd class="cs-num font-semibold text-[var(--cs-brand)]">44,80 DH</dd>
          </div>
        </dl>

        <button
          type="button"
          class="mt-4 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-[var(--cs-radius-sm)] bg-[var(--cs-brand)] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[var(--cs-brand-hover)] cursor-pointer"
          @click="handleTryCommercant"
        >
          <Play class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Charger cet exemple Commerçant</span>
        </button>
      </div>
    </div>

    <!-- Onglet 4 : Marge, Comparaison A/B et Export CSV -->
    <div v-else class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div class="space-y-4 lg:col-span-7">
        <h3 class="text-base font-semibold text-[var(--cs-ink)]">
          Formules de marge, comparaison A / B et confidentialité
        </h3>
        <ul class="space-y-3 text-[13px] leading-relaxed text-[var(--cs-ink-secondary)]">
          <li>
            <strong class="text-[var(--cs-ink)]">Marge unitaire HT :</strong>
            <span class="cs-num">PV_HT × (1 − commission) − frais_fixes − coût_unitaire</span>. Si le résultat est négatif, une alerte « Perte par vente » s’affiche en plus de la couleur rouge.
          </li>
          <li>
            <strong class="text-[var(--cs-ink)]">Prix cible HT :</strong>
            <span class="cs-num">(coût_unitaire + frais_fixes) ÷ (1 − commission − marge_cible)</span>, arrondi au centime supérieur pour garantir la marge. La somme commission + marge cible doit rester strictement inférieure à 100 %.
          </li>
          <li>
            <strong class="text-[var(--cs-ink)]">Comparaison A / B :</strong>
            activez le scénario B ou cliquez sur « Dupliquer A dans B » pour mesurer les écarts <span class="cs-num">B − A</span> (en devise, en unités ou en points de pourcentage <span class="cs-num">pts</span>).
          </li>
          <li>
            <strong class="text-[var(--cs-ink)]">Confidentialité et export CSV :</strong>
            vos formules ne quittent jamais votre navigateur et sont effacées à l’actualisation de la page. Cliquez sur « Exporter CSV » pour conserver un fichier prêt pour Excel ou LibreOffice (UTF-8 avec BOM, séparateur point-virgule).
          </li>
        </ul>
      </div>

      <div class="flex flex-col justify-between rounded-[var(--cs-radius-md)] border border-[var(--cs-border)] bg-[var(--cs-surface-subtle)]/60 p-4 lg:col-span-5">
        <div>
          <h4 class="text-sm font-semibold text-[var(--cs-ink)]">
            Comparer deux scénarios en un clic
          </h4>
          <p class="mt-2 text-[13px] leading-relaxed text-[var(--cs-ink-secondary)]">
            Chargez une comparaison prête à l’emploi entre un lot fabriqué en interne (scénario A) et un devis marque blanche (scénario B) pour voir immédiatement les écarts de budget, de coût unitaire et de marge.
          </p>
        </div>

        <button
          type="button"
          class="mt-4 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-[var(--cs-radius-sm)] bg-[var(--cs-brand)] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[var(--cs-brand-hover)] cursor-pointer"
          @click="handleTryComparison"
        >
          <Play class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Charger une comparaison A / B</span>
        </button>
      </div>
    </div>
  </section>
</template>
