import type { ScenarioId, ScenarioInput } from './types.ts';

export interface PresetBundle {
  id: string;
  label: string;
  description: string;
  enableB: boolean;
  scenarioA: ScenarioInput;
  scenarioB?: ScenarioInput;
}

export function createEmptyFabricant(id: ScenarioId, name: string): ScenarioInput {
  return {
    id,
    name,
    mode: 'fabricant',
    fabricant: {
      batchWeight: '',
      batchWeightUnit: 'kg',
      ingredients: [
        { id: `${id}-ing-1`, name: 'Aqua (Eau purifiée)', percentage: '', pricePerKg: '0' },
      ],
      unitContentGrams: '',
      lossPercent: '0',
      actualSellableUnits: '',
      packagingCount: '0',
      packagingUnitPrice: '0',
      laborCost: '0',
      otherCosts: '0',
    },
    commercant: {
      orderedQuantity: '',
      supplierUnitPrice: '',
      minOrderQuantity: '',
      unsellableUnits: '0',
      transportCost: '0',
      labelingCost: '0',
      otherCosts: '0',
    },
    sales: {
      sellingPriceHt: '',
      targetMarginPercent: '',
      commissionPercent: '0',
      fixedFeePerUnit: '0',
    },
  };
}

export function createEmptyCommercant(id: ScenarioId, name: string): ScenarioInput {
  const base = createEmptyFabricant(id, name);
  base.mode = 'commercant';
  return base;
}

export function cloneScenarioToId(source: ScenarioInput, targetId: ScenarioId, nameSuffix?: string): ScenarioInput {
  const copy = JSON.parse(JSON.stringify(source)) as ScenarioInput;
  copy.id = targetId;
  if (nameSuffix) {
    copy.name = `${source.name.replace(/\s*\(copie\)$/i, '')} ${nameSuffix}`.trim();
  }
  copy.fabricant.ingredients = copy.fabricant.ingredients.map((ing, index) => ({
    ...ing,
    id: `${targetId}-ing-${Date.now()}-${index}`,
  }));
  return copy;
}

export function createModeExample(id: ScenarioId, mode: 'fabricant' | 'commercant'): ScenarioInput {
  if (mode === 'fabricant') {
    return {
      id,
      name: `Exemple Fabricant ${id} — Crème 100 g (10 kg)`,
      mode: 'fabricant',
      fabricant: {
        batchWeight: '10',
        batchWeightUnit: 'kg',
        ingredients: [
          { id: `${id}-ex-1`, name: 'Aqua (Eau purifiée)', percentage: '72', pricePerKg: '4' },
          { id: `${id}-ex-2`, name: 'Huile d’argan bio', percentage: '12', pricePerKg: '280' },
          { id: `${id}-ex-3`, name: 'Beurre de karité', percentage: '8', pricePerKg: '140' },
          { id: `${id}-ex-4`, name: 'Émulsifiant végétal', percentage: '5', pricePerKg: '220' },
          { id: `${id}-ex-5`, name: 'Actif glycérine & vitamine E', percentage: '2', pricePerKg: '350' },
          { id: `${id}-ex-6`, name: 'Conservateur & parfum naturel', percentage: '1', pricePerKg: '620' },
        ],
        unitContentGrams: '100',
        lossPercent: '5',
        actualSellableUnits: '',
        packagingCount: '100',
        packagingUnitPrice: '4,50',
        laborCost: '350',
        otherCosts: '120',
      },
      commercant: createEmptyCommercant(id, '').commercant,
      sales: {
        sellingPriceHt: '48',
        targetMarginPercent: '55',
        commissionPercent: '10',
        fixedFeePerUnit: '1,50',
      },
    };
  }

  return {
    id,
    name: `Exemple Commerçant ${id} — Devis 500 unités`,
    mode: 'commercant',
    fabricant: createEmptyFabricant(id, '').fabricant,
    commercant: {
      orderedQuantity: '500',
      supplierUnitPrice: '20',
      minOrderQuantity: '500',
      unsellableUnits: '0',
      transportCost: '600',
      labelingCost: '600',
      otherCosts: '0',
    },
    sales: {
      sellingPriceHt: '40',
      targetMarginPercent: '40',
      commissionPercent: '10',
      fixedFeePerUnit: '0',
    },
  };
}

export const PRESET_BUNDLES: PresetBundle[] = [
  {
    id: 'fab-vs-mb',
    label: 'Fabrication interne vs Marque blanche',
    description: 'Compare un lot fabriqué de 10 kg (crème 100 g) face à un devis marque blanche de 500 unités.',
    enableB: true,
    scenarioA: {
      id: 'A',
      name: 'Crème hydratante 100 g — Lot 10 kg',
      mode: 'fabricant',
      fabricant: {
        batchWeight: '10',
        batchWeightUnit: 'kg',
        ingredients: [
          { id: 'a-ing-1', name: 'Aqua (Eau purifiée)', percentage: '72', pricePerKg: '4' },
          { id: 'a-ing-2', name: 'Huile d’argan bio', percentage: '12', pricePerKg: '280' },
          { id: 'a-ing-3', name: 'Beurre de karité', percentage: '8', pricePerKg: '140' },
          { id: 'a-ing-4', name: 'Émulsifiant végétal', percentage: '5', pricePerKg: '220' },
          { id: 'a-ing-5', name: 'Actif glycérine & vitamine E', percentage: '2', pricePerKg: '350' },
          { id: 'a-ing-6', name: 'Conservateur & parfum naturel', percentage: '1', pricePerKg: '620' },
        ],
        unitContentGrams: '100',
        lossPercent: '5',
        actualSellableUnits: '',
        packagingCount: '100',
        packagingUnitPrice: '4,50',
        laborCost: '350',
        otherCosts: '120',
      },
      commercant: {
        orderedQuantity: '500',
        supplierUnitPrice: '20',
        minOrderQuantity: '300',
        unsellableUnits: '0',
        transportCost: '600',
        labelingCost: '0',
        otherCosts: '0',
      },
      sales: {
        sellingPriceHt: '48',
        targetMarginPercent: '55',
        commissionPercent: '10',
        fixedFeePerUnit: '1,50',
      },
    },
    scenarioB: {
      id: 'B',
      name: 'Crème hydratante 100 g — Devis Marque Blanche',
      mode: 'commercant',
      fabricant: createEmptyFabricant('B', 'Crème hydratante 100 g — Devis Marque Blanche').fabricant,
      commercant: {
        orderedQuantity: '500',
        supplierUnitPrice: '18,50',
        minOrderQuantity: '500',
        unsellableUnits: '4',
        transportCost: '650',
        labelingCost: '380',
        otherCosts: '150',
      },
      sales: {
        sellingPriceHt: '48',
        targetMarginPercent: '55',
        commissionPercent: '10',
        fixedFeePerUnit: '1,50',
      },
    },
  },
  {
    id: 'deux-devis',
    label: 'Deux devis fournisseur (500 vs 1 000 u.)',
    description: 'Compare un devis A de 500 unités à 20 DH et un devis B de 1 000 unités à 16 DH.',
    enableB: true,
    scenarioA: {
      id: 'A',
      name: 'Devis fournisseur A — 500 unités',
      mode: 'commercant',
      fabricant: createEmptyFabricant('A', 'Devis fournisseur A').fabricant,
      commercant: {
        orderedQuantity: '500',
        supplierUnitPrice: '20',
        minOrderQuantity: '500',
        unsellableUnits: '0',
        transportCost: '600',
        labelingCost: '0',
        otherCosts: '0',
      },
      sales: {
        sellingPriceHt: '40',
        targetMarginPercent: '40',
        commissionPercent: '10',
        fixedFeePerUnit: '0',
      },
    },
    scenarioB: {
      id: 'B',
      name: 'Devis fournisseur B — 1 000 unités',
      mode: 'commercant',
      fabricant: createEmptyFabricant('B', 'Devis fournisseur B').fabricant,
      commercant: {
        orderedQuantity: '1000',
        supplierUnitPrice: '16',
        minOrderQuantity: '1000',
        unsellableUnits: '0',
        transportCost: '600',
        labelingCost: '0',
        otherCosts: '0',
      },
      sales: {
        sellingPriceHt: '40',
        targetMarginPercent: '40',
        commissionPercent: '10',
        fixedFeePerUnit: '0',
      },
    },
  },
  {
    id: 'deux-tailles-lot',
    label: 'Deux tailles de lot fabricant (10 kg vs 50 kg)',
    description: 'Mesure l’effet d’échelle entre un premier lot de 10 kg et un lot de 50 kg.',
    enableB: true,
    scenarioA: {
      id: 'A',
      name: 'Sérum huileux 30 g — Petit lot 10 kg',
      mode: 'fabricant',
      fabricant: {
        batchWeight: '10',
        batchWeightUnit: 'kg',
        ingredients: [
          { id: 'lot-a-1', name: 'Huile de figue de Barbarie', percentage: '15', pricePerKg: '1800' },
          { id: 'lot-a-2', name: 'Huile de jojoba', percentage: '54,5', pricePerKg: '240' },
          { id: 'lot-a-3', name: 'Squalane d’olive', percentage: '30', pricePerKg: '320' },
          { id: 'lot-a-4', name: 'Tocophérol (Vitamine E)', percentage: '0,5', pricePerKg: '520' },
        ],
        unitContentGrams: '30',
        lossPercent: '6',
        actualSellableUnits: '',
        packagingCount: '330',
        packagingUnitPrice: '6,80',
        laborCost: '450',
        otherCosts: '180',
      },
      commercant: createEmptyCommercant('A', '').commercant,
      sales: {
        sellingPriceHt: '110',
        targetMarginPercent: '60',
        commissionPercent: '12',
        fixedFeePerUnit: '2',
      },
    },
    scenarioB: {
      id: 'B',
      name: 'Sérum huileux 30 g — Lot industriel 50 kg',
      mode: 'fabricant',
      fabricant: {
        batchWeight: '50',
        batchWeightUnit: 'kg',
        ingredients: [
          { id: 'lot-b-1', name: 'Huile de figue de Barbarie', percentage: '15', pricePerKg: '1580' },
          { id: 'lot-b-2', name: 'Huile de jojoba', percentage: '54,5', pricePerKg: '210' },
          { id: 'lot-b-3', name: 'Squalane d’olive', percentage: '30', pricePerKg: '285' },
          { id: 'lot-b-4', name: 'Tocophérol (Vitamine E)', percentage: '0,5', pricePerKg: '480' },
        ],
        unitContentGrams: '30',
        lossPercent: '3,5',
        actualSellableUnits: '',
        packagingCount: '1650',
        packagingUnitPrice: '4,90',
        laborCost: '1250',
        otherCosts: '360',
      },
      commercant: createEmptyCommercant('B', '').commercant,
      sales: {
        sellingPriceHt: '110',
        targetMarginPercent: '60',
        commissionPercent: '12',
        fixedFeePerUnit: '2',
      },
    },
  },
];
