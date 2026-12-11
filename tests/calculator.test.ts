import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  compareScenarios,
  evaluateScenario,
  formatMoney,
  formatPercent,
} from '../src/core/calculator.ts';
import { buildCsvExport, sanitizeCsvTextCell } from '../src/core/csvExport.ts';
import { formatRationalFrench, parseDecimalInput, parseIntegerInput } from '../src/core/decimal.ts';
import { createEmptyCommercant, createEmptyFabricant } from '../src/core/presets.ts';

describe('CosméCoût — Cas de recette du cahier des charges', () => {
  it('1. Ingrédient : 10 kg, part 5 %, 80 DH/kg -> 500 g et 40,00 DH', () => {
    const sc = createEmptyFabricant('A', 'Test ingrédient');
    sc.fabricant.batchWeight = '10';
    sc.fabricant.batchWeightUnit = 'kg';
    sc.fabricant.unitContentGrams = '100';
    sc.fabricant.ingredients = [
      { id: '1', name: 'Actif', percentage: '5', pricePerKg: '80' },
      { id: '2', name: 'Base', percentage: '95', pricePerKg: '80' },
    ];

    const res = evaluateScenario(sc);
    assert.equal(formatRationalFrench(res.ingredients[0].quantityGrams!, 0, { thousands: false }), '500');
    assert.equal(formatMoney(res.ingredients[0].cost!, 'MAD'), '40,00 DH');
  });

  it('2. Lot fabricant : 10 kg, 5%+95% à 80 DH/kg, pertes 5%, pot 100 g, 100 emb à 2 DH, MO 100, autres 40 -> 95 pots, 1 140,00 DH, 12,00 DH/pot', () => {
    const sc = createEmptyFabricant('A', 'Lot fabricant');
    sc.fabricant.batchWeight = '10';
    sc.fabricant.batchWeightUnit = 'kg';
    sc.fabricant.unitContentGrams = '100';
    sc.fabricant.lossPercent = '5';
    sc.fabricant.packagingCount = '100';
    sc.fabricant.packagingUnitPrice = '2';
    sc.fabricant.laborCost = '100';
    sc.fabricant.otherCosts = '40';
    sc.fabricant.ingredients = [
      { id: '1', name: 'Ing A', percentage: '5', pricePerKg: '80' },
      { id: '2', name: 'Ing B', percentage: '95', pricePerKg: '80' },
    ];

    const res = evaluateScenario(sc);
    assert.equal(res.sellableUnits, 95n);
    assert.equal(res.unitsSource, 'estimated');
    assert.equal(formatMoney(res.totalCost!, 'MAD'), '1\u202F140,00 DH');
    assert.equal(formatMoney(res.unitCost!, 'MAD'), '12,00 DH');
  });

  it('3 & 4. Devis A (500 x 20 + 600) vs Devis B (1000 x 16 + 600) et écarts B - A', () => {
    const scA = createEmptyCommercant('A', 'Devis A');
    scA.commercant.orderedQuantity = '500';
    scA.commercant.supplierUnitPrice = '20';
    scA.commercant.transportCost = '600';
    scA.commercant.unsellableUnits = '0';

    const scB = createEmptyCommercant('B', 'Devis B');
    scB.commercant.orderedQuantity = '1000';
    scB.commercant.supplierUnitPrice = '16';
    scB.commercant.transportCost = '600';
    scB.commercant.unsellableUnits = '0';

    const resA = evaluateScenario(scA);
    const resB = evaluateScenario(scB);

    assert.equal(formatMoney(resA.totalCost!, 'MAD'), '10\u202F600,00 DH');
    assert.equal(formatMoney(resA.unitCost!, 'MAD'), '21,20 DH');
    assert.equal(formatMoney(resB.totalCost!, 'MAD'), '16\u202F600,00 DH');
    assert.equal(formatMoney(resB.unitCost!, 'MAD'), '16,60 DH');

    const comp = compareScenarios(resA, resB, scA, scB, 'MAD');
    const rowTotal = comp.find((r) => r.key === 'totalCost')!;
    const rowUnit = comp.find((r) => r.key === 'unitCost')!;
    assert.equal(rowTotal.delta.formatted, '+6\u202F000,00 DH');
    assert.equal(rowUnit.delta.formatted, '−4,60 DH');
  });

  it('5. Devis A avec rebut : 2 unités non vendables -> 498 unités et 21,29 DH affichés', () => {
    const scA = createEmptyCommercant('A', 'Devis A rebut');
    scA.commercant.orderedQuantity = '500';
    scA.commercant.supplierUnitPrice = '20';
    scA.commercant.transportCost = '600';
    scA.commercant.unsellableUnits = '2';

    const res = evaluateScenario(scA);
    assert.equal(res.sellableUnits, 498n);
    assert.equal(formatMoney(res.unitCost!, 'MAD'), '21,29 DH');
  });

  it('6. Marge sur le devis A : 40 DH HT, commission 10 %, frais fixes 0 -> commission 4,00 DH, marge 14,80 DH, taux 37,00 %', () => {
    const scA = createEmptyCommercant('A', 'Devis A');
    scA.commercant.orderedQuantity = '500';
    scA.commercant.supplierUnitPrice = '20';
    scA.commercant.transportCost = '600';
    scA.sales.sellingPriceHt = '40';
    scA.sales.commissionPercent = '10';
    scA.sales.fixedFeePerUnit = '0';

    const res = evaluateScenario(scA);
    assert.equal(formatMoney(res.sales.commissionPerUnit!, 'MAD'), '4,00 DH');
    assert.equal(formatMoney(res.sales.marginPerUnit!, 'MAD'), '14,80 DH');
    assert.equal(formatPercent(res.sales.marginRatePercent!), '37,00 %');
    assert.equal(res.sales.isNegativeMargin, false);
  });

  it('7. Prix cible sur le devis A : commission 10 %, cible 40 %, frais fixes 0 -> 42,40 DH', () => {
    const scA = createEmptyCommercant('A', 'Devis A');
    scA.commercant.orderedQuantity = '500';
    scA.commercant.supplierUnitPrice = '20';
    scA.commercant.transportCost = '600';
    scA.sales.commissionPercent = '10';
    scA.sales.targetMarginPercent = '40';
    scA.sales.fixedFeePerUnit = '0';

    const res = evaluateScenario(scA);
    assert.equal(formatMoney(res.sales.targetPriceHt!, 'MAD'), '42,40 DH');
  });

  it('8. Arrondi du prix cible au centime supérieur : coût 10 DH, frais fixes 1 DH, comm 10 %, cible 30 % -> 18,34 DH', () => {
    const sc = createEmptyCommercant('A', 'Arrondi');
    sc.commercant.orderedQuantity = '100';
    sc.commercant.supplierUnitPrice = '10';
    sc.sales.commissionPercent = '10';
    sc.sales.targetMarginPercent = '30';
    sc.sales.fixedFeePerUnit = '1';

    const res = evaluateScenario(sc);
    assert.equal(formatMoney(res.sales.targetPriceHt!, 'MAD'), '18,34 DH');
  });

  it('9. Marge négative : coût unitaire 21,20 DH, prix HT 20 DH, commission 10 %, frais fixes 0 -> −3,20 DH et −16,00 %', () => {
    const sc = createEmptyCommercant('A', 'Marge négative');
    sc.commercant.orderedQuantity = '500';
    sc.commercant.supplierUnitPrice = '20';
    sc.commercant.transportCost = '600';
    sc.sales.sellingPriceHt = '20';
    sc.sales.commissionPercent = '10';
    sc.sales.fixedFeePerUnit = '0';

    const res = evaluateScenario(sc);
    assert.equal(res.sales.isNegativeMargin, true);
    assert.equal(formatMoney(res.sales.marginPerUnit!, 'MAD'), '−3,20 DH');
    assert.equal(formatPercent(res.sales.marginRatePercent!), '−16,00 %');
  });

  it('10. Taux incompatibles : commission 30 %, cible 70 % -> erreur prix cible seule, autres résultats visibles', () => {
    const sc = createEmptyCommercant('A', 'Taux incompatibles');
    sc.commercant.orderedQuantity = '500';
    sc.commercant.supplierUnitPrice = '20';
    sc.commercant.transportCost = '600';
    sc.sales.sellingPriceHt = '40';
    sc.sales.commissionPercent = '30';
    sc.sales.targetMarginPercent = '70';

    const res = evaluateScenario(sc);
    assert.equal(res.sales.targetPriceRateConflict, true);
    assert.equal(
      res.sales.targetPriceError,
      'La commission et la marge cible doivent totaliser moins de 100 %',
    );
    assert.equal(res.sales.targetPriceHt, null);
    // Other results remain valid and displayed
    assert.equal(formatMoney(res.unitCost!, 'MAD'), '21,20 DH');
    assert.equal(formatMoney(res.sales.marginPerUnit!, 'MAD'), '6,80 DH');
  });

  it('11. Poids équivalents : 10 kg et 10 000 g produisent des résultats strictement identiques', () => {
    const scKg = createEmptyFabricant('A', '10 kg');
    scKg.fabricant.batchWeight = '10';
    scKg.fabricant.batchWeightUnit = 'kg';
    scKg.fabricant.unitContentGrams = '100';
    scKg.fabricant.lossPercent = '5';
    scKg.fabricant.packagingCount = '100';
    scKg.fabricant.packagingUnitPrice = '2';
    scKg.fabricant.laborCost = '100';
    scKg.fabricant.otherCosts = '40';
    scKg.fabricant.ingredients = [
      { id: '1', name: 'A', percentage: '5', pricePerKg: '80' },
      { id: '2', name: 'B', percentage: '95', pricePerKg: '80' },
    ];

    const scG = createEmptyFabricant('B', '10000 g');
    scG.fabricant = { ...scKg.fabricant, batchWeight: '10000', batchWeightUnit: 'g' };

    const resKg = evaluateScenario(scKg);
    const resG = evaluateScenario(scG);

    assert.equal(resKg.sellableUnits, resG.sellableUnits);
    assert.equal(formatMoney(resKg.totalCost!, 'MAD'), formatMoney(resG.totalCost!, 'MAD'));
    assert.equal(formatMoney(resKg.unitCost!, 'MAD'), formatMoney(resG.unitCost!, 'MAD'));
  });

  it('12. Formule incomplète : total 99,9 % -> écart de 0,1 point et calcul de coût bloqué', () => {
    const sc = createEmptyFabricant('A', 'Incomplète');
    sc.fabricant.batchWeight = '10';
    sc.fabricant.batchWeightUnit = 'kg';
    sc.fabricant.unitContentGrams = '100';
    sc.fabricant.ingredients = [
      { id: '1', name: 'A', percentage: '4,9', pricePerKg: '80' },
      { id: '2', name: 'B', percentage: '95', pricePerKg: '80' },
    ];

    const res = evaluateScenario(sc);
    assert.equal(res.isFormulaComplete, false);
    assert.equal(formatRationalFrench(res.formulaDeltaPercent!, 4, { trimTrailingZeros: true }), '0,1');
    assert.equal(res.totalCost, null);
    assert.equal(res.unitCost, null);
  });

  it('13. Aucune unité vendable (réelles = 0) : coût du lot visible, coût unitaire et marge non calculables', () => {
    const sc = createEmptyFabricant('A', 'Zéro vendable');
    sc.fabricant.batchWeight = '10';
    sc.fabricant.batchWeightUnit = 'kg';
    sc.fabricant.unitContentGrams = '100';
    sc.fabricant.actualSellableUnits = '0';
    sc.fabricant.packagingCount = '100';
    sc.fabricant.packagingUnitPrice = '2';
    sc.fabricant.ingredients = [{ id: '1', name: 'Base', percentage: '100', pricePerKg: '80' }];
    sc.sales.sellingPriceHt = '30';
    sc.sales.targetMarginPercent = '40';

    const res = evaluateScenario(sc);
    assert.equal(res.sellableUnits, 0n);
    assert.equal(res.unitsSource, 'actual');
    assert.equal(res.isZeroSellableUnits, true);
    assert.equal(formatMoney(res.totalCost!, 'MAD'), '1\u202F000,00 DH');
    assert.equal(res.unitCost, null);
    assert.equal(res.sales.marginPerUnit, null);
    assert.equal(res.sales.targetPriceHt, null);
  });

  it('14. Cas complet vérifié : 500 u. à 20 DH, transport 600 DH, étiquetage 600 DH, PV 40 DH HT, comm 10 %, frais fixes 0, cible 40 % -> 22,40 DH, 13,60 DH, 34,00 % et 44,80 DH', () => {
    const sc = createEmptyCommercant('A', 'Cas complet');
    sc.commercant.orderedQuantity = '500';
    sc.commercant.supplierUnitPrice = '20';
    sc.commercant.transportCost = '600';
    sc.commercant.labelingCost = '600';
    sc.commercant.unsellableUnits = '0';
    sc.sales.sellingPriceHt = '40';
    sc.sales.commissionPercent = '10';
    sc.sales.fixedFeePerUnit = '0';
    sc.sales.targetMarginPercent = '40';

    const res = evaluateScenario(sc);
    assert.equal(formatMoney(res.totalCost!, 'MAD'), '11\u202F200,00 DH');
    assert.equal(res.sellableUnits, 500n);
    assert.equal(formatMoney(res.unitCost!, 'MAD'), '22,40 DH');
    assert.equal(formatMoney(res.sales.commissionPerUnit!, 'MAD'), '4,00 DH');
    assert.equal(formatMoney(res.sales.marginPerUnit!, 'MAD'), '13,60 DH');
    assert.equal(formatPercent(res.sales.marginRatePercent!), '34,00 %');
    assert.equal(formatMoney(res.sales.targetPriceHt!, 'MAD'), '44,80 DH');
  });
});

describe('Validation des saisies, MOQ, numérateur nul et export CSV', () => {
  it('détecte la simulation lorsque la quantité est inférieure au minimum fournisseur', () => {
    const sc = createEmptyCommercant('A', 'MOQ test');
    sc.commercant.orderedQuantity = '250';
    sc.commercant.minOrderQuantity = '500';
    sc.commercant.supplierUnitPrice = '20';

    const res = evaluateScenario(sc);
    assert.equal(res.isBelowMoqSimulation, true);
    assert.equal(res.moqWarning, 'Quantité inférieure au minimum fournisseur');
  });

  it('indique que tout prix strictement positif satisfait la cible quand coût unitaire + frais fixes = 0', () => {
    const sc = createEmptyCommercant('A', 'Coût nul');
    sc.commercant.orderedQuantity = '100';
    sc.commercant.supplierUnitPrice = '0';
    sc.sales.targetMarginPercent = '30';

    const res = evaluateScenario(sc);
    assert.equal(res.sales.targetPriceAnyPositive, true);
    assert.equal(res.sales.targetPriceHt, null);
  });

  it('rejette les entrées ambiguës et les fractions pour les champs entiers', () => {
    assert.equal(parseDecimalInput('12,5').kind, 'valid');
    assert.equal(parseDecimalInput('12.5').kind, 'valid');
    assert.equal(parseDecimalInput('12.5.3').kind, 'invalid');
    assert.equal(parseDecimalInput('Infinity').kind, 'invalid');
    assert.equal(parseDecimalInput('NaN').kind, 'invalid');
    assert.equal(parseIntegerInput('12,5').kind, 'invalid');
    assert.equal(parseIntegerInput('0').value, 0n);
    assert.equal(parseIntegerInput('').kind, 'empty');
  });

  it('génère un CSV UTF-8 avec BOM, neutralise les formules textuelles et conserve le signe des nombres négatifs', () => {
    assert.equal(sanitizeCsvTextCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
    assert.equal(sanitizeCsvTextCell('+100'), "'+100");
    assert.equal(sanitizeCsvTextCell('-test'), "'-test");
    assert.equal(sanitizeCsvTextCell('@cmd'), "'@cmd");

    const sc = createEmptyCommercant('A', '=Malicious;Name');
    sc.commercant.orderedQuantity = '500';
    sc.commercant.supplierUnitPrice = '20';
    sc.commercant.transportCost = '600';
    sc.sales.sellingPriceHt = '20';
    sc.sales.commissionPercent = '10';

    const res = evaluateScenario(sc);
    const csv = buildCsvExport({
      currency: 'MAD',
      inputA: sc,
      evalA: res,
      includeB: false,
    });

    assert.ok(csv.startsWith('\uFEFF'), 'BOM UTF-8 manquant');
    assert.ok(csv.includes('"\'=Malicious;Name"'), 'Neutralisation/échappement CSV manquant');
    assert.ok(csv.includes('Marge par unité HT;-3,20;'), 'Signe négatif numérique non préservé');
    assert.ok(csv.includes('Taux de marge sur prix de vente HT;-16,00;'), 'Taux négatif non préservé');
  });
});
