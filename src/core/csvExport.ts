import { compareScenarios, currencySymbol } from './calculator.ts';
import { formatIntegerFrench, formatRationalFrench, type Rational } from './decimal.ts';
import type { CurrencyCode, ScenarioEvaluation, ScenarioInput } from './types.ts';

const UTF8_BOM = '\uFEFF';
const FORMULA_TRIGGER_RE = /^[=+\-@\t\r]/;

/**
 * Neutralize spreadsheet formula triggers on free-text labels while preserving
 * the exact minus/plus sign on calculated numeric values.
 */
export function sanitizeCsvTextCell(raw: string): string {
  const str = String(raw ?? '');
  const neutralized = FORMULA_TRIGGER_RE.test(str) ? `'${str}` : str;
  return escapeCsvCell(neutralized);
}

export function formatCsvNumericCell(rawNumber: string): string {
  return escapeCsvCell(rawNumber);
}

export function escapeCsvCell(value: string): string {
  if (/[;"\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function num2(val: Rational | null, showPlus = false): string {
  if (!val) return '';
  return formatRationalFrench(val, 2, {
    showPlus,
    asciiMinus: true,
    thousands: false,
  });
}

function numTrim(val: Rational | null, maxDecimals = 4): string {
  if (!val) return '';
  return formatRationalFrench(val, maxDecimals, {
    asciiMinus: true,
    thousands: false,
    trimTrailingZeros: true,
  });
}

interface CsvRowSpec {
  cells: { value: string; numeric?: boolean }[];
}

function encodeRow(row: CsvRowSpec): string {
  return row.cells
    .map((cell) =>
      cell.numeric ? formatCsvNumericCell(cell.value) : sanitizeCsvTextCell(cell.value),
    )
    .join(';');
}

function appendScenarioSection(
  rows: CsvRowSpec[],
  input: ScenarioInput,
  evaluation: ScenarioEvaluation,
  currency: CurrencyCode,
) {
  const sym = currencySymbol(currency);
  rows.push({ cells: [{ value: '' }] });
  rows.push({
    cells: [
      { value: `SCÉNARIO ${input.id}` },
      { value: input.name },
      { value: input.mode === 'fabricant' ? 'Mode Fabricant' : 'Mode Commerçant' },
    ],
  });

  rows.push({ cells: [{ value: 'Hypothèses saisies' }, { value: 'Valeur' }, { value: 'Unité' }] });

  if (input.mode === 'fabricant') {
    const f = input.fabricant;
    rows.push({
      cells: [{ value: 'Poids du lot brut' }, { value: f.batchWeight.replace('.', ','), numeric: true }, { value: f.batchWeightUnit }],
    });
    rows.push({
      cells: [{ value: 'Contenance par unité' }, { value: f.unitContentGrams.replace('.', ','), numeric: true }, { value: 'g' }],
    });
    rows.push({
      cells: [{ value: 'Pertes de production' }, { value: (f.lossPercent || '0').replace('.', ','), numeric: true }, { value: '%' }],
    });
    rows.push({
      cells: [
        { value: 'Unités vendables réelles' },
        { value: f.actualSellableUnits.trim() === '' ? 'Non renseigné' : f.actualSellableUnits },
        { value: 'unités' },
      ],
    });
    rows.push({
      cells: [{ value: 'Nombre d’emballages imputés' }, { value: f.packagingCount || '0', numeric: true }, { value: 'unités' }],
    });
    rows.push({
      cells: [{ value: 'Prix unitaire emballage HT' }, { value: (f.packagingUnitPrice || '0').replace('.', ','), numeric: true }, { value: sym }],
    });
    rows.push({
      cells: [{ value: 'Main-d’œuvre HT (lot)' }, { value: (f.laborCost || '0').replace('.', ','), numeric: true }, { value: sym }],
    });
    rows.push({
      cells: [{ value: 'Autres frais HT (lot)' }, { value: (f.otherCosts || '0').replace('.', ','), numeric: true }, { value: sym }],
    });

    rows.push({ cells: [{ value: '' }] });
    rows.push({
      cells: [
        { value: 'Ingrédient' },
        { value: 'Part (%)' },
        { value: `Prix au kg HT (${sym})` },
        { value: 'Quantité (g)' },
        { value: `Coût HT (${sym})` },
      ],
    });

    for (const ing of evaluation.ingredients) {
      rows.push({
        cells: [
          { value: ing.name || 'Sans nom' },
          { value: numTrim(ing.partPercent, 4), numeric: true },
          { value: num2(ing.pricePerKg), numeric: true },
          { value: numTrim(ing.quantityGrams, 2), numeric: true },
          { value: num2(ing.cost), numeric: true },
        ],
      });
    }
  } else {
    const c = input.commercant;
    rows.push({
      cells: [{ value: 'Quantité commandée' }, { value: c.orderedQuantity, numeric: true }, { value: 'unités' }],
    });
    rows.push({
      cells: [{ value: 'Prix fournisseur HT unitaire' }, { value: c.supplierUnitPrice.replace('.', ','), numeric: true }, { value: sym }],
    });
    rows.push({
      cells: [
        { value: 'Minimum de commande fournisseur' },
        { value: c.minOrderQuantity.trim() === '' ? 'Non renseigné' : c.minOrderQuantity },
        { value: 'unités' },
      ],
    });
    rows.push({
      cells: [{ value: 'Unités non vendables' }, { value: c.unsellableUnits || '0', numeric: true }, { value: 'unités' }],
    });
    rows.push({
      cells: [{ value: 'Transport HT' }, { value: (c.transportCost || '0').replace('.', ','), numeric: true }, { value: sym }],
    });
    rows.push({
      cells: [{ value: 'Étiquetage HT' }, { value: (c.labelingCost || '0').replace('.', ','), numeric: true }, { value: sym }],
    });
    rows.push({
      cells: [{ value: 'Autres frais HT' }, { value: (c.otherCosts || '0').replace('.', ','), numeric: true }, { value: sym }],
    });
  }

  // Sales parameters
  rows.push({
    cells: [
      { value: 'Prix de vente HT' },
      {
        value: input.sales.sellingPriceHt.trim() === '' ? 'À renseigner' : input.sales.sellingPriceHt.replace('.', ','),
        numeric: input.sales.sellingPriceHt.trim() !== '',
      },
      { value: sym },
    ],
  });
  rows.push({
    cells: [{ value: 'Commission (% PV HT)' }, { value: (input.sales.commissionPercent || '0').replace('.', ','), numeric: true }, { value: '%' }],
  });
  rows.push({
    cells: [{ value: 'Frais fixes par unité vendue HT' }, { value: (input.sales.fixedFeePerUnit || '0').replace('.', ','), numeric: true }, { value: sym }],
  });
  rows.push({
    cells: [
      { value: 'Marge cible (%)' },
      {
        value: input.sales.targetMarginPercent.trim() === '' ? 'À renseigner' : input.sales.targetMarginPercent.replace('.', ','),
        numeric: input.sales.targetMarginPercent.trim() !== '',
      },
      { value: '%' },
    ],
  });

  // Calculated results
  rows.push({ cells: [{ value: '' }] });
  rows.push({ cells: [{ value: 'Résultats calculés' }, { value: 'Valeur' }, { value: 'Unité / Remarque' }] });

  rows.push({
    cells: [
      { value: input.mode === 'fabricant' ? 'Coût total du lot HT' : 'Coût total de la commande HT' },
      { value: evaluation.totalCost ? num2(evaluation.totalCost) : 'Non calculable', numeric: evaluation.totalCost !== null },
      { value: evaluation.isBelowMoqSimulation ? `${sym} (Simulation — Quantité inférieure au minimum fournisseur)` : sym },
    ],
  });

  rows.push({
    cells: [
      { value: 'Unités vendables' },
      {
        value:
          evaluation.sellableUnits !== null
            ? formatIntegerFrench(evaluation.sellableUnits, { asciiMinus: true, thousands: false })
            : 'Non calculable',
        numeric: evaluation.sellableUnits !== null,
      },
      {
        value:
          evaluation.unitsSource === 'actual'
            ? 'unités (réelles saisies)'
            : evaluation.unitsSource === 'estimated'
              ? 'unités (estimées)'
              : 'unités',
      },
    ],
  });

  rows.push({
    cells: [
      { value: input.mode === 'fabricant' ? 'Coût unitaire HT' : 'Coût rendu unitaire HT' },
      { value: evaluation.unitCost ? num2(evaluation.unitCost) : 'Non calculable', numeric: evaluation.unitCost !== null },
      { value: `${sym} / unité` },
    ],
  });

  rows.push({
    cells: [
      { value: 'Commission par unité HT' },
      {
        value: evaluation.sales.commissionPerUnit
          ? num2(evaluation.sales.commissionPerUnit)
          : input.sales.sellingPriceHt.trim() === ''
            ? 'À renseigner'
            : 'Non calculable',
        numeric: evaluation.sales.commissionPerUnit !== null,
      },
      { value: `${sym} / unité` },
    ],
  });

  rows.push({
    cells: [
      { value: 'Marge par unité HT' },
      {
        value: evaluation.sales.marginPerUnit
          ? num2(evaluation.sales.marginPerUnit)
          : input.sales.sellingPriceHt.trim() === ''
            ? 'À renseigner'
            : 'Non calculable',
        numeric: evaluation.sales.marginPerUnit !== null,
      },
      {
        value: evaluation.sales.isNegativeMargin ? `${sym} / unité (Perte par vente)` : `${sym} / unité`,
      },
    ],
  });

  rows.push({
    cells: [
      { value: 'Taux de marge sur prix de vente HT' },
      {
        value: evaluation.sales.marginRatePercent
          ? num2(evaluation.sales.marginRatePercent)
          : input.sales.sellingPriceHt.trim() === ''
            ? 'À renseigner'
            : 'Non calculable',
        numeric: evaluation.sales.marginRatePercent !== null,
      },
      { value: '%' },
    ],
  });

  rows.push({
    cells: [
      { value: 'Prix cible HT' },
      {
        value: evaluation.sales.targetPriceAnyPositive
          ? 'Tout prix strictement positif'
          : evaluation.sales.targetPriceHt
            ? num2(evaluation.sales.targetPriceHt)
            : evaluation.sales.targetPriceRateConflict
              ? 'Non calculable'
              : input.sales.targetMarginPercent.trim() === ''
                ? 'À renseigner'
                : 'Non calculable',
        numeric: evaluation.sales.targetPriceHt !== null,
      },
      {
        value: evaluation.sales.targetPriceError ?? `${sym} / unité`,
      },
    ],
  });
}

export function buildCsvExport(params: {
  currency: CurrencyCode;
  inputA: ScenarioInput;
  evalA: ScenarioEvaluation;
  includeB: boolean;
  inputB?: ScenarioInput;
  evalB?: ScenarioEvaluation;
}): string {
  const { currency, inputA, evalA, includeB, inputB, evalB } = params;
  const sym = currencySymbol(currency);
  const rows: CsvRowSpec[] = [
    { cells: [{ value: 'CosméCoût — Export de chiffrage cosmétique (HT)' }] },
    { cells: [{ value: 'Devise commune' }, { value: `${currency} (${sym})` }] },
    { cells: [{ value: 'Montants' }, { value: 'Hors taxes (HT)' }] },
  ];

  // Summary comparison table if B is included
  if (includeB && inputB && evalB) {
    const compRows = compareScenarios(evalA, evalB, inputA, inputB, currency);
    rows.push({ cells: [{ value: '' }] });
    rows.push({
      cells: [
        { value: 'SYNTHÈSE COMPARATIVE A vs B' },
        { value: `Scénario A — ${inputA.name}` },
        { value: `Scénario B — ${inputB.name}` },
        { value: 'Écart (B − A)' },
      ],
    });

    for (const row of compRows) {
      const formatCell = (cell: typeof row.valueA, isDelta = false): { value: string; numeric?: boolean } => {
        if (cell.status !== 'value') {
          return { value: cell.formatted };
        }
        if (row.unitKind === 'integer' && cell.integer !== undefined) {
          return {
            value: formatIntegerFrench(cell.integer, {
              showPlus: isDelta,
              asciiMinus: true,
              thousands: false,
            }),
            numeric: true,
          };
        }
        if (cell.numeric) {
          return {
            value: num2(cell.numeric, isDelta),
            numeric: true,
          };
        }
        return { value: cell.formatted };
      };

      rows.push({
        cells: [
          { value: row.label },
          formatCell(row.valueA, false),
          formatCell(row.valueB, false),
          formatCell(row.delta, true),
        ],
      });
    }
  }

  appendScenarioSection(rows, inputA, evalA, currency);

  if (includeB && inputB && evalB) {
    appendScenarioSection(rows, inputB, evalB, currency);
  }

  return `${UTF8_BOM}${rows.map(encodeRow).join('\r\n')}\r\n`;
}
