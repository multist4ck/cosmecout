import {
  HUNDRED,
  ONE,
  THOUSAND,
  ZERO,
  add,
  ceilScaled,
  cmp,
  div,
  floorToBigInt,
  formatIntegerFrench,
  formatRationalFrench,
  formatScaledFrench,
  isNegative,
  isPositive,
  isZero,
  mul,
  parseDecimalInput,
  parseIntegerInput,
  rational,
  scaledToRational,
  sub,
  type Rational,
} from './decimal.ts';
import type {
  ComparisonRow,
  ComparisonValue,
  CostBreakdownItem,
  CurrencyCode,
  IngredientResult,
  SalesInput,
  SalesResult,
  ScenarioEvaluation,
  ScenarioInput,
  UnitsSource,
} from './types.ts';

export const FORMULA_TARGET_UNITS = 1_000_000n; // 100.0000 % in 10^-4 % integer units
export const MAX_FORMULA_DECIMALS = 4;

export const CURRENCY_META: Record<CurrencyCode, { code: CurrencyCode; symbol: string; label: string }> = {
  MAD: { code: 'MAD', symbol: 'DH', label: 'MAD (DH)' },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  USD: { code: 'USD', symbol: '$', label: 'USD ($)' },
};

export function currencySymbol(currency: CurrencyCode): string {
  return CURRENCY_META[currency].symbol;
}

export function formatMoney(value: Rational, currency: CurrencyCode, showPlus = false): string {
  return `${formatRationalFrench(value, 2, { showPlus })} ${currencySymbol(currency)}`;
}

export function formatPercent(value: Rational, showPlus = false): string {
  return `${formatRationalFrench(value, 2, { showPlus })} %`;
}

export function formatPoints(value: Rational): string {
  return `${formatRationalFrench(value, 2, { showPlus: true })} pts`;
}

function parseNonNegativeDefaultZero(
  raw: string,
  fieldLabel: string,
): { value: Rational | null; error?: string } {
  const parsed = parseDecimalInput(raw);
  if (parsed.kind === 'empty') {
    return { value: ZERO };
  }
  if (parsed.kind === 'invalid' || !parsed.value) {
    return { value: null, error: `${fieldLabel} : ${parsed.reason}` };
  }
  if (isNegative(parsed.value)) {
    return { value: null, error: `${fieldLabel} doit être supérieur ou égal à 0.` };
  }
  return { value: parsed.value };
}

function evaluateSales(
  salesInput: SalesInput,
  unitCost: Rational | null,
): SalesResult {
  const errors: SalesResult['errors'] = {};

  // Selling price HT (optional, strictly > 0 if filled)
  let sellingPriceHt: Rational | null = null;
  const parsedPrice = parseDecimalInput(salesInput.sellingPriceHt);
  if (parsedPrice.kind === 'invalid') {
    errors.sellingPriceHt = parsedPrice.reason;
  } else if (parsedPrice.kind === 'valid' && parsedPrice.value) {
    if (!isPositive(parsedPrice.value)) {
      errors.sellingPriceHt = 'Le prix de vente HT doit être strictement supérieur à 0.';
    } else {
      sellingPriceHt = parsedPrice.value;
    }
  }

  // Commission % (defaults to 0, 0 <= c < 100)
  let commissionPercentVal: Rational | null = ZERO;
  const parsedCommission = parseDecimalInput(salesInput.commissionPercent);
  if (parsedCommission.kind === 'invalid') {
    errors.commissionPercent = parsedCommission.reason;
    commissionPercentVal = null;
  } else if (parsedCommission.kind === 'valid' && parsedCommission.value) {
    if (isNegative(parsedCommission.value) || cmp(parsedCommission.value, HUNDRED) >= 0) {
      errors.commissionPercent = 'La commission doit être comprise entre 0 % inclus et 100 % exclu.';
      commissionPercentVal = null;
    } else {
      commissionPercentVal = parsedCommission.value;
    }
  }

  // Fixed fee per unit sold (defaults to 0, >= 0)
  let fixedFeePerUnit: Rational | null = ZERO;
  const parsedFixedFee = parseDecimalInput(salesInput.fixedFeePerUnit);
  if (parsedFixedFee.kind === 'invalid') {
    errors.fixedFeePerUnit = parsedFixedFee.reason;
    fixedFeePerUnit = null;
  } else if (parsedFixedFee.kind === 'valid' && parsedFixedFee.value) {
    if (isNegative(parsedFixedFee.value)) {
      errors.fixedFeePerUnit = 'Les frais fixes par unité doivent être supérieurs ou égaux à 0.';
      fixedFeePerUnit = null;
    } else {
      fixedFeePerUnit = parsedFixedFee.value;
    }
  }

  // Target margin % (optional, 0 <= m < 100)
  let targetMarginPercentVal: Rational | null = null;
  const parsedTarget = parseDecimalInput(salesInput.targetMarginPercent);
  if (parsedTarget.kind === 'invalid') {
    errors.targetMarginPercent = parsedTarget.reason;
  } else if (parsedTarget.kind === 'valid' && parsedTarget.value) {
    if (isNegative(parsedTarget.value) || cmp(parsedTarget.value, HUNDRED) >= 0) {
      errors.targetMarginPercent = 'La marge cible doit être comprise entre 0 % inclus et 100 % exclu.';
    } else {
      targetMarginPercentVal = parsedTarget.value;
    }
  }

  const commissionRate = commissionPercentVal !== null ? div(commissionPercentVal, HUNDRED) : null;
  const targetMarginRate = targetMarginPercentVal !== null ? div(targetMarginPercentVal, HUNDRED) : null;

  // Commission per unit = sellingPriceHt * commissionRate
  const commissionPerUnit =
    sellingPriceHt !== null && commissionRate !== null
      ? mul(sellingPriceHt, commissionRate)
      : null;

  // Margin per unit = sellingPriceHt * (1 - commissionRate) - fixedFeePerUnit - unitCost
  let marginPerUnit: Rational | null = null;
  let marginRatePercent: Rational | null = null;
  if (
    sellingPriceHt !== null &&
    commissionRate !== null &&
    fixedFeePerUnit !== null &&
    unitCost !== null
  ) {
    const netRevenue = mul(sellingPriceHt, sub(ONE, commissionRate));
    marginPerUnit = sub(sub(netRevenue, fixedFeePerUnit), unitCost);
    marginRatePercent = mul(div(marginPerUnit, sellingPriceHt), HUNDRED);
  }

  // Target price HT = (unitCost + fixedFeePerUnit) / (1 - commissionRate - targetMarginRate)
  let targetPriceHt: Rational | null = null;
  let targetPriceExact: Rational | null = null;
  let targetPriceAnyPositive = false;
  let targetPriceRateConflict = false;
  let targetPriceError: string | null = null;

  if (commissionRate !== null && targetMarginRate !== null) {
    const rateSum = add(commissionRate, targetMarginRate);
    if (cmp(rateSum, ONE) >= 0) {
      targetPriceRateConflict = true;
      targetPriceError = 'La commission et la marge cible doivent totaliser moins de 100 %';
    } else if (unitCost !== null && fixedFeePerUnit !== null) {
      const numerator = add(unitCost, fixedFeePerUnit);
      if (isZero(numerator)) {
        targetPriceAnyPositive = true;
      } else {
        const denominator = sub(ONE, rateSum);
        targetPriceExact = div(numerator, denominator);
        const ceiledCents = ceilScaled(targetPriceExact, 2);
        targetPriceHt = scaledToRational(ceiledCents, 2);
      }
    }
  }

  return {
    sellingPriceHt,
    commissionRate,
    fixedFeePerUnit,
    targetMarginRate,
    commissionPerUnit,
    marginPerUnit,
    marginRatePercent,
    isNegativeMargin: marginPerUnit !== null && isNegative(marginPerUnit),
    targetPriceHt,
    targetPriceExact,
    targetPriceAnyPositive,
    targetPriceRateConflict,
    targetPriceError,
    errors,
  };
}

export function evaluateFabricant(scenario: ScenarioInput): ScenarioEvaluation {
  const input = scenario.fabricant;
  const errors: Record<string, string> = {};

  // 1. Batch weight (> 0, g or kg)
  let batchWeightGrams: Rational | null = null;
  let batchWeightKg: Rational | null = null;
  const parsedWeight = parseDecimalInput(input.batchWeight);
  if (parsedWeight.kind === 'empty') {
    errors.batchWeight = 'Indiquez le poids du lot brut.';
  } else if (parsedWeight.kind === 'invalid' || !parsedWeight.value) {
    errors.batchWeight = parsedWeight.reason ?? 'Poids invalide.';
  } else if (!isPositive(parsedWeight.value)) {
    errors.batchWeight = 'Le poids du lot brut doit être strictement supérieur à 0.';
  } else if (input.batchWeightUnit === 'kg') {
    batchWeightKg = parsedWeight.value;
    batchWeightGrams = mul(parsedWeight.value, THOUSAND);
  } else {
    batchWeightGrams = parsedWeight.value;
    batchWeightKg = div(parsedWeight.value, THOUSAND);
  }

  // 2. Unit content in g (> 0)
  let unitContentGrams: Rational | null = null;
  const parsedContent = parseDecimalInput(input.unitContentGrams);
  if (parsedContent.kind === 'empty') {
    errors.unitContentGrams = 'Indiquez la contenance nette par unité (en g).';
  } else if (parsedContent.kind === 'invalid' || !parsedContent.value) {
    errors.unitContentGrams = parsedContent.reason ?? 'Contenance invalide.';
  } else if (!isPositive(parsedContent.value)) {
    errors.unitContentGrams = 'La contenance doit être strictement supérieure à 0 g.';
  } else {
    unitContentGrams = parsedContent.value;
  }

  // 3. Loss percent (0 <= loss < 100)
  let lossRate: Rational | null = null;
  const parsedLoss = parseDecimalInput(input.lossPercent);
  if (parsedLoss.kind === 'empty') {
    lossRate = ZERO;
  } else if (parsedLoss.kind === 'invalid' || !parsedLoss.value) {
    errors.lossPercent = parsedLoss.reason ?? 'Taux de perte invalide.';
  } else if (isNegative(parsedLoss.value) || cmp(parsedLoss.value, HUNDRED) >= 0) {
    errors.lossPercent = 'Les pertes doivent être comprises entre 0 % inclus et 100 % exclu.';
  } else {
    lossRate = div(parsedLoss.value, HUNDRED);
  }

  // 4. Optional actual sellable units (integer >= 0)
  let actualUnits: bigint | null = null;
  const parsedActual = parseIntegerInput(input.actualSellableUnits);
  if (parsedActual.kind === 'invalid') {
    errors.actualSellableUnits = parsedActual.reason ?? 'Nombre entier attendu.';
  } else if (parsedActual.kind === 'valid' && parsedActual.value !== undefined) {
    if (parsedActual.value < 0n) {
      errors.actualSellableUnits = 'Les unités vendables réelles doivent être supérieures ou égales à 0.';
    } else {
      actualUnits = parsedActual.value;
    }
  }

  // 5. Packaging (integer >= 0, unit price >= 0)
  let packagingCount: bigint | null = null;
  const parsedPackCount = parseIntegerInput(input.packagingCount);
  if (parsedPackCount.kind === 'empty') {
    packagingCount = 0n;
  } else if (parsedPackCount.kind === 'invalid' || parsedPackCount.value === undefined) {
    errors.packagingCount = parsedPackCount.reason ?? 'Nombre entier attendu.';
  } else if (parsedPackCount.value < 0n) {
    errors.packagingCount = 'Le nombre d’emballages doit être supérieur ou égal à 0.';
  } else {
    packagingCount = parsedPackCount.value;
  }

  const parsedPackPrice = parseNonNegativeDefaultZero(input.packagingUnitPrice, 'Prix emballage HT');
  if (parsedPackPrice.error) errors.packagingUnitPrice = parsedPackPrice.error;

  const parsedLabor = parseNonNegativeDefaultZero(input.laborCost, 'Main-d’œuvre');
  if (parsedLabor.error) errors.laborCost = parsedLabor.error;

  const parsedOther = parseNonNegativeDefaultZero(input.otherCosts, 'Autres frais');
  if (parsedOther.error) errors.otherCosts = parsedOther.error;

  // 6. Ingredients & integer-precision 100.0000% check
  let formulaSumUnits = 0n;
  let allPartsParseable = input.ingredients.length > 0;
  let allIngredientCostsValid = input.ingredients.length > 0;
  let ingredientsCostSum = ZERO;

  if (input.ingredients.length === 0) {
    errors.formula = 'Ajoutez au moins un ingrédient à la formule.';
  }

  const ingredients: IngredientResult[] = input.ingredients.map((row) => {
    const rowErrors: IngredientResult['errors'] = {};
    let partPercent: Rational | null = null;
    let pricePerKg: Rational | null = null;

    const parsedPart = parseDecimalInput(row.percentage);
    if (parsedPart.kind === 'empty') {
      rowErrors.percentage = 'Pourcentage requis.';
      allPartsParseable = false;
      allIngredientCostsValid = false;
    } else if (parsedPart.kind === 'invalid' || !parsedPart.value) {
      rowErrors.percentage = parsedPart.reason ?? 'Pourcentage invalide.';
      allPartsParseable = false;
      allIngredientCostsValid = false;
    } else if ((parsedPart.decimalPlaces ?? 0) > MAX_FORMULA_DECIMALS) {
      rowErrors.percentage = 'Maximum 4 décimales autorisées.';
      allPartsParseable = false;
      allIngredientCostsValid = false;
    } else if (isNegative(parsedPart.value) || cmp(parsedPart.value, HUNDRED) > 0) {
      rowErrors.percentage = 'Entre 0 % et 100 %.';
      allPartsParseable = false;
      allIngredientCostsValid = false;
    } else {
      partPercent = parsedPart.value;
      // Convert exact decimal percentage (<= 4 decimals) to integer 10^-4 % units
      const scaled = mul(partPercent, rational(10_000n, 1n));
      formulaSumUnits += scaled.num / scaled.den;
    }

    const parsedIngPrice = parseDecimalInput(row.pricePerKg);
    if (parsedIngPrice.kind === 'empty') {
      pricePerKg = ZERO;
    } else if (parsedIngPrice.kind === 'invalid' || !parsedIngPrice.value) {
      rowErrors.pricePerKg = parsedIngPrice.reason ?? 'Prix au kg invalide.';
      allIngredientCostsValid = false;
    } else if (isNegative(parsedIngPrice.value)) {
      rowErrors.pricePerKg = 'Prix >= 0 attendu.';
      allIngredientCostsValid = false;
    } else {
      pricePerKg = parsedIngPrice.value;
    }

    const quantityKg =
      batchWeightKg !== null && partPercent !== null
        ? div(mul(batchWeightKg, partPercent), HUNDRED)
        : null;
    const quantityGrams = quantityKg !== null ? mul(quantityKg, THOUSAND) : null;
    const cost =
      quantityKg !== null && pricePerKg !== null ? mul(quantityKg, pricePerKg) : null;

    if (cost !== null) {
      ingredientsCostSum = add(ingredientsCostSum, cost);
    } else {
      allIngredientCostsValid = false;
    }

    return {
      id: row.id,
      name: row.name,
      partPercent,
      pricePerKg,
      quantityKg,
      quantityGrams,
      cost,
      errors: rowErrors,
    };
  });

  const formulaTotalTenThousandths = allPartsParseable ? formulaSumUnits : null;
  const formulaTotalPercent =
    formulaTotalTenThousandths !== null
      ? rational(formulaTotalTenThousandths, 10_000n)
      : null;
  const formulaDeltaPercent =
    formulaTotalTenThousandths !== null
      ? rational(FORMULA_TARGET_UNITS - formulaTotalTenThousandths, 10_000n)
      : null;
  const isFormulaComplete =
    allPartsParseable && formulaTotalTenThousandths === FORMULA_TARGET_UNITS;

  if (input.ingredients.length > 0 && !isFormulaComplete) {
    if (formulaDeltaPercent !== null) {
      const absDelta = isNegative(formulaDeltaPercent)
        ? mul(formulaDeltaPercent, rational(-1n, 1n))
        : formulaDeltaPercent;
      const direction = isPositive(formulaDeltaPercent) ? 'manquent' : 'en trop';
      errors.formula = `La formule totalise ${formatRationalFrench(formulaTotalPercent!, 4, { trimTrailingZeros: true })} % (${formatRationalFrench(absDelta, 4, { trimTrailingZeros: true })} point${cmp(absDelta, ONE) > 0 ? 's' : ''} ${direction} pour atteindre 100 %).`;
    } else {
      errors.formula = 'Corrigez les pourcentages de la formule pour atteindre exactement 100 %.';
    }
  }

  // Net mass & estimated units
  const netMassGrams =
    batchWeightGrams !== null && lossRate !== null
      ? mul(batchWeightGrams, sub(ONE, lossRate))
      : null;

  const estimatedUnits =
    netMassGrams !== null && unitContentGrams !== null
      ? floorToBigInt(div(netMassGrams, unitContentGrams))
      : null;

  let sellableUnits: bigint | null = null;
  let unitsSource: UnitsSource | null = null;
  if (errors.actualSellableUnits === undefined && actualUnits !== null) {
    sellableUnits = actualUnits;
    unitsSource = 'actual';
  } else if (errors.actualSellableUnits === undefined && estimatedUnits !== null) {
    sellableUnits = estimatedUnits;
    unitsSource = 'estimated';
  }

  const isZeroSellableUnits = sellableUnits !== null && sellableUnits === 0n;

  // Total batch cost: blocked if formula != 100% or any cost input invalid
  const canComputeBatchCost =
    isFormulaComplete &&
    allIngredientCostsValid &&
    batchWeightKg !== null &&
    packagingCount !== null &&
    parsedPackPrice.value !== null &&
    parsedLabor.value !== null &&
    parsedOther.value !== null;

  let totalCost: Rational | null = null;
  let breakdown: CostBreakdownItem[] = [];

  if (canComputeBatchCost) {
    const packagingCost = mul(rational(packagingCount!, 1n), parsedPackPrice.value!);
    const laborVal = parsedLabor.value!;
    const otherVal = parsedOther.value!;
    totalCost = add(add(add(ingredientsCostSum, packagingCost), laborVal), otherVal);

    const makeItem = (label: string, amount: Rational): CostBreakdownItem => ({
      label,
      amount,
      sharePercent:
        totalCost && isPositive(totalCost)
          ? mul(div(amount, totalCost), HUNDRED)
          : null,
    });

    breakdown = [
      makeItem('Matières premières (vrac)', ingredientsCostSum),
      makeItem('Emballages imputés', packagingCost),
      makeItem('Main-d’œuvre', laborVal),
      makeItem('Autres frais de lot', otherVal),
    ];
  }

  const unitCost =
    totalCost !== null && sellableUnits !== null && sellableUnits > 0n
      ? div(totalCost, rational(sellableUnits, 1n))
      : null;

  const sales = evaluateSales(scenario.sales, unitCost);

  return {
    id: scenario.id,
    name: scenario.name,
    mode: 'fabricant',
    formulaTotalTenThousandths,
    formulaTotalPercent,
    formulaDeltaPercent,
    isFormulaComplete,
    ingredients,
    batchWeightGrams,
    netMassGrams,
    estimatedUnits,
    sellableUnits,
    unitsSource,
    isZeroSellableUnits,
    totalCost,
    unitCost,
    isBelowMoqSimulation: false,
    moqWarning: null,
    breakdown,
    sales,
    errors,
    hasBlockingCostError: !canComputeBatchCost,
  };
}

export function evaluateCommercant(scenario: ScenarioInput): ScenarioEvaluation {
  const input = scenario.commercant;
  const errors: Record<string, string> = {};

  // 1. Ordered quantity (integer > 0)
  let orderedQty: bigint | null = null;
  const parsedQty = parseIntegerInput(input.orderedQuantity);
  if (parsedQty.kind === 'empty') {
    errors.orderedQuantity = 'Indiquez la quantité commandée.';
  } else if (parsedQty.kind === 'invalid' || parsedQty.value === undefined) {
    errors.orderedQuantity = parsedQty.reason ?? 'Entier strictement positif attendu.';
  } else if (parsedQty.value <= 0n) {
    errors.orderedQuantity = 'La quantité commandée doit être un entier strictement positif.';
  } else {
    orderedQty = parsedQty.value;
  }

  // 2. Supplier unit price HT (>= 0)
  let supplierUnitPrice: Rational | null = null;
  const parsedUnitPrice = parseDecimalInput(input.supplierUnitPrice);
  if (parsedUnitPrice.kind === 'empty') {
    errors.supplierUnitPrice = 'Indiquez le prix fournisseur HT par unité.';
  } else if (parsedUnitPrice.kind === 'invalid' || !parsedUnitPrice.value) {
    errors.supplierUnitPrice = parsedUnitPrice.reason ?? 'Montant invalide.';
  } else if (isNegative(parsedUnitPrice.value)) {
    errors.supplierUnitPrice = 'Le prix fournisseur doit être supérieur ou égal à 0.';
  } else {
    supplierUnitPrice = parsedUnitPrice.value;
  }

  // 3. Optional MOQ (integer > 0)
  let moq: bigint | null = null;
  const parsedMoq = parseIntegerInput(input.minOrderQuantity);
  if (parsedMoq.kind === 'invalid') {
    errors.minOrderQuantity = parsedMoq.reason ?? 'Entier strictement positif attendu.';
  } else if (parsedMoq.kind === 'valid' && parsedMoq.value !== undefined) {
    if (parsedMoq.value <= 0n) {
      errors.minOrderQuantity = 'Le minimum de commande doit être un entier strictement positif.';
    } else {
      moq = parsedMoq.value;
    }
  }

  // 4. Unsellable units (integer 0 <= unsellable <= orderedQty, default 0)
  let unsellable: bigint | null = 0n;
  const parsedUnsellable = parseIntegerInput(input.unsellableUnits);
  if (parsedUnsellable.kind === 'invalid') {
    errors.unsellableUnits = parsedUnsellable.reason ?? 'Entier attendu.';
    unsellable = null;
  } else if (parsedUnsellable.kind === 'valid' && parsedUnsellable.value !== undefined) {
    if (parsedUnsellable.value < 0n) {
      errors.unsellableUnits = 'Les unités non vendables doivent être supérieures ou égales à 0.';
      unsellable = null;
    } else if (orderedQty !== null && parsedUnsellable.value > orderedQty) {
      errors.unsellableUnits = `Ne peut pas dépasser la quantité commandée (${formatIntegerFrench(orderedQty)}).`;
      unsellable = null;
    } else {
      unsellable = parsedUnsellable.value;
    }
  }

  // 5. Transport, labeling, other costs (>= 0, default 0)
  const parsedTransport = parseNonNegativeDefaultZero(input.transportCost, 'Transport');
  if (parsedTransport.error) errors.transportCost = parsedTransport.error;

  const parsedLabeling = parseNonNegativeDefaultZero(input.labelingCost, 'Étiquetage');
  if (parsedLabeling.error) errors.labelingCost = parsedLabeling.error;

  const parsedOther = parseNonNegativeDefaultZero(input.otherCosts, 'Autres frais');
  if (parsedOther.error) errors.otherCosts = parsedOther.error;

  const isBelowMoqSimulation = orderedQty !== null && moq !== null && orderedQty < moq;
  const moqWarning = isBelowMoqSimulation
    ? 'Quantité inférieure au minimum fournisseur'
    : null;

  const sellableUnits =
    orderedQty !== null && unsellable !== null && unsellable <= orderedQty
      ? orderedQty - unsellable
      : null;

  const isZeroSellableUnits = sellableUnits !== null && sellableUnits === 0n;

  const canComputeOrderCost =
    orderedQty !== null &&
    supplierUnitPrice !== null &&
    parsedTransport.value !== null &&
    parsedLabeling.value !== null &&
    parsedOther.value !== null;

  let totalCost: Rational | null = null;
  let breakdown: CostBreakdownItem[] = [];

  if (canComputeOrderCost) {
    const goodsCost = mul(rational(orderedQty!, 1n), supplierUnitPrice!);
    const transportVal = parsedTransport.value!;
    const labelingVal = parsedLabeling.value!;
    const otherVal = parsedOther.value!;
    totalCost = add(add(add(goodsCost, transportVal), labelingVal), otherVal);

    const makeItem = (label: string, amount: Rational): CostBreakdownItem => ({
      label,
      amount,
      sharePercent:
        totalCost && isPositive(totalCost)
          ? mul(div(amount, totalCost), HUNDRED)
          : null,
    });

    breakdown = [
      makeItem('Achat marchandise fournisseur', goodsCost),
      makeItem('Transport', transportVal),
      makeItem('Étiquetage', labelingVal),
      makeItem('Autres frais de commande', otherVal),
    ];
  }

  const unitCost =
    totalCost !== null && sellableUnits !== null && sellableUnits > 0n
      ? div(totalCost, rational(sellableUnits, 1n))
      : null;

  const sales = evaluateSales(scenario.sales, unitCost);

  return {
    id: scenario.id,
    name: scenario.name,
    mode: 'commercant',
    formulaTotalTenThousandths: null,
    formulaTotalPercent: null,
    formulaDeltaPercent: null,
    isFormulaComplete: true,
    ingredients: [],
    batchWeightGrams: null,
    netMassGrams: null,
    estimatedUnits: null,
    sellableUnits,
    unitsSource: sellableUnits !== null ? 'ordered_minus_unsellable' : null,
    isZeroSellableUnits,
    totalCost,
    unitCost,
    isBelowMoqSimulation,
    moqWarning,
    breakdown,
    sales,
    errors,
    hasBlockingCostError: !canComputeOrderCost,
  };
}

export function evaluateScenario(scenario: ScenarioInput): ScenarioEvaluation {
  return scenario.mode === 'fabricant'
    ? evaluateFabricant(scenario)
    : evaluateCommercant(scenario);
}

function makeMoneyCell(
  val: Rational | null,
  currency: CurrencyCode,
  missingWhenEmpty: boolean,
): ComparisonValue {
  if (val !== null) {
    return {
      status: 'value',
      numeric: val,
      formatted: formatMoney(val, currency),
      isNegative: isNegative(val),
    };
  }
  return {
    status: missingWhenEmpty ? 'missing' : 'uncalculable',
    formatted: missingWhenEmpty ? 'À renseigner' : 'Non calculable',
  };
}

function makePercentCell(
  val: Rational | null,
  missingWhenEmpty: boolean,
): ComparisonValue {
  if (val !== null) {
    return {
      status: 'value',
      numeric: val,
      formatted: formatPercent(val),
      isNegative: isNegative(val),
    };
  }
  return {
    status: missingWhenEmpty ? 'missing' : 'uncalculable',
    formatted: missingWhenEmpty ? 'À renseigner' : 'Non calculable',
  };
}

function makeIntegerCell(val: bigint | null): ComparisonValue {
  if (val !== null) {
    return {
      status: 'value',
      integer: val,
      numeric: rational(val, 1n),
      formatted: `${formatIntegerFrench(val)} u.`,
      isNegative: val < 0n,
    };
  }
  return {
    status: 'uncalculable',
    formatted: 'Non calculable',
  };
}

function makeDeltaCell(
  a: ComparisonValue,
  b: ComparisonValue,
  unitKind: 'currency' | 'integer' | 'percent',
  currency: CurrencyCode,
): ComparisonValue {
  if (a.status !== 'value' || b.status !== 'value') {
    const anyMissing = a.status === 'missing' || b.status === 'missing';
    return {
      status: anyMissing ? 'missing' : 'uncalculable',
      formatted: anyMissing ? 'À renseigner' : 'Non calculable',
    };
  }

  if (unitKind === 'integer' && a.integer !== undefined && b.integer !== undefined) {
    const diff = b.integer - a.integer;
    return {
      status: 'value',
      integer: diff,
      numeric: rational(diff, 1n),
      formatted: `${formatIntegerFrench(diff, { showPlus: true })} u.`,
      isNegative: diff < 0n,
    };
  }

  if (a.numeric && b.numeric) {
    const diff = sub(b.numeric, a.numeric);
    if (unitKind === 'currency') {
      return {
        status: 'value',
        numeric: diff,
        formatted: formatMoney(diff, currency, true),
        isNegative: isNegative(diff),
      };
    }
    return {
      status: 'value',
      numeric: diff,
      formatted: formatPoints(diff),
      isNegative: isNegative(diff),
    };
  }

  return { status: 'uncalculable', formatted: 'Non calculable' };
}

export function compareScenarios(
  evalA: ScenarioEvaluation,
  evalB: ScenarioEvaluation,
  inputA: ScenarioInput,
  inputB: ScenarioInput,
  currency: CurrencyCode,
): ComparisonRow[] {
  const priceMissingA = inputA.sales.sellingPriceHt.trim() === '';
  const priceMissingB = inputB.sales.sellingPriceHt.trim() === '';
  const targetMissingA = inputA.sales.targetMarginPercent.trim() === '';
  const targetMissingB = inputB.sales.targetMarginPercent.trim() === '';

  const totalCostA = makeMoneyCell(evalA.totalCost, currency, false);
  const totalCostB = makeMoneyCell(evalB.totalCost, currency, false);

  const unitsA = makeIntegerCell(evalA.sellableUnits);
  const unitsB = makeIntegerCell(evalB.sellableUnits);

  const unitCostA = makeMoneyCell(evalA.unitCost, currency, false);
  const unitCostB = makeMoneyCell(evalB.unitCost, currency, false);

  const priceA = makeMoneyCell(evalA.sales.sellingPriceHt, currency, priceMissingA);
  const priceB = makeMoneyCell(evalB.sales.sellingPriceHt, currency, priceMissingB);

  const marginA = makeMoneyCell(
    evalA.sales.marginPerUnit,
    currency,
    priceMissingA && !evalA.hasBlockingCostError && evalA.unitCost !== null,
  );
  const marginB = makeMoneyCell(
    evalB.sales.marginPerUnit,
    currency,
    priceMissingB && !evalB.hasBlockingCostError && evalB.unitCost !== null,
  );

  const marginRateA = makePercentCell(
    evalA.sales.marginRatePercent,
    priceMissingA && !evalA.hasBlockingCostError && evalA.unitCost !== null,
  );
  const marginRateB = makePercentCell(
    evalB.sales.marginRatePercent,
    priceMissingB && !evalB.hasBlockingCostError && evalB.unitCost !== null,
  );

  const targetA: ComparisonValue = evalA.sales.targetPriceAnyPositive
    ? {
        status: 'value',
        formatted: '> 0 (tout prix positif)',
        note: 'Tout prix strictement positif satisfait la marge cible.',
      }
    : makeMoneyCell(
        evalA.sales.targetPriceHt,
        currency,
        targetMissingA && !evalA.sales.targetPriceRateConflict && evalA.unitCost !== null,
      );

  const targetB: ComparisonValue = evalB.sales.targetPriceAnyPositive
    ? {
        status: 'value',
        formatted: '> 0 (tout prix positif)',
        note: 'Tout prix strictement positif satisfait la marge cible.',
      }
    : makeMoneyCell(
        evalB.sales.targetPriceHt,
        currency,
        targetMissingB && !evalB.sales.targetPriceRateConflict && evalB.unitCost !== null,
      );

  return [
    {
      key: 'totalCost',
      label: 'Coût total (lot ou commande) HT',
      unitKind: 'currency',
      valueA: totalCostA,
      valueB: totalCostB,
      delta: makeDeltaCell(totalCostA, totalCostB, 'currency', currency),
    },
    {
      key: 'sellableUnits',
      label: 'Unités vendables',
      unitKind: 'integer',
      valueA: unitsA,
      valueB: unitsB,
      delta: makeDeltaCell(unitsA, unitsB, 'integer', currency),
    },
    {
      key: 'unitCost',
      label: 'Coût unitaire HT',
      unitKind: 'currency',
      valueA: unitCostA,
      valueB: unitCostB,
      delta: makeDeltaCell(unitCostA, unitCostB, 'currency', currency),
    },
    {
      key: 'sellingPriceHt',
      label: 'Prix de vente HT',
      unitKind: 'currency',
      valueA: priceA,
      valueB: priceB,
      delta: makeDeltaCell(priceA, priceB, 'currency', currency),
    },
    {
      key: 'marginPerUnit',
      label: 'Marge unitaire HT',
      unitKind: 'currency',
      valueA: marginA,
      valueB: marginB,
      delta: makeDeltaCell(marginA, marginB, 'currency', currency),
    },
    {
      key: 'marginRatePercent',
      label: 'Taux de marge sur PV HT',
      unitKind: 'percent',
      valueA: marginRateA,
      valueB: marginRateB,
      delta: makeDeltaCell(marginRateA, marginRateB, 'percent', currency),
    },
    {
      key: 'targetPriceHt',
      label: 'Prix cible HT',
      unitKind: 'currency',
      valueA: targetA,
      valueB: targetB,
      delta: makeDeltaCell(targetA, targetB, 'currency', currency),
    },
  ];
}

export function formatWeightSmart(grams: Rational): string {
  if (cmp(grams, THOUSAND) >= 0) {
    return `${formatRationalFrench(div(grams, THOUSAND), 3, { trimTrailingZeros: true })} kg`;
  }
  return `${formatRationalFrench(grams, 2, { trimTrailingZeros: true })} g`;
}

export function formatFormulaPercent(tenThousandths: bigint): string {
  const raw = formatScaledFrench(tenThousandths, 4, { thousands: false });
  return raw.replace(/,0+$/, '').replace(/(,\d*?[1-9])0+$/, '$1');
}
