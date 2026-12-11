import type { Rational } from './decimal.ts';

export type CurrencyCode = 'MAD' | 'EUR' | 'USD';

export type ScenarioMode = 'fabricant' | 'commercant';

export type WeightUnit = 'g' | 'kg';

export type ScenarioId = 'A' | 'B';

export interface IngredientInput {
  id: string;
  name: string;
  percentage: string;
  pricePerKg: string;
}

export interface FabricantInput {
  batchWeight: string;
  batchWeightUnit: WeightUnit;
  ingredients: IngredientInput[];
  unitContentGrams: string;
  lossPercent: string;
  actualSellableUnits: string;
  packagingCount: string;
  packagingUnitPrice: string;
  laborCost: string;
  otherCosts: string;
}

export interface CommercantInput {
  orderedQuantity: string;
  supplierUnitPrice: string;
  minOrderQuantity: string;
  unsellableUnits: string;
  transportCost: string;
  labelingCost: string;
  otherCosts: string;
}

export interface SalesInput {
  sellingPriceHt: string;
  targetMarginPercent: string;
  commissionPercent: string;
  fixedFeePerUnit: string;
}

export interface ScenarioInput {
  id: ScenarioId;
  name: string;
  mode: ScenarioMode;
  fabricant: FabricantInput;
  commercant: CommercantInput;
  sales: SalesInput;
}

export interface IngredientResult {
  id: string;
  name: string;
  partPercent: Rational | null;
  pricePerKg: Rational | null;
  quantityKg: Rational | null;
  quantityGrams: Rational | null;
  cost: Rational | null;
  errors: {
    name?: string;
    percentage?: string;
    pricePerKg?: string;
  };
}

export type UnitsSource = 'estimated' | 'actual' | 'ordered_minus_unsellable';

export interface CostBreakdownItem {
  label: string;
  amount: Rational;
  sharePercent: Rational | null;
}

export interface SalesResult {
  sellingPriceHt: Rational | null;
  commissionRate: Rational | null;
  fixedFeePerUnit: Rational | null;
  targetMarginRate: Rational | null;
  commissionPerUnit: Rational | null;
  marginPerUnit: Rational | null;
  marginRatePercent: Rational | null;
  isNegativeMargin: boolean;
  targetPriceHt: Rational | null;
  targetPriceExact: Rational | null;
  targetPriceAnyPositive: boolean;
  targetPriceRateConflict: boolean;
  targetPriceError: string | null;
  errors: {
    sellingPriceHt?: string;
    targetMarginPercent?: string;
    commissionPercent?: string;
    fixedFeePerUnit?: string;
  };
}

export interface ScenarioEvaluation {
  id: ScenarioId;
  name: string;
  mode: ScenarioMode;
  // Formula check (Fabricant)
  formulaTotalTenThousandths: bigint | null;
  formulaTotalPercent: Rational | null;
  formulaDeltaPercent: Rational | null;
  isFormulaComplete: boolean;
  ingredients: IngredientResult[];
  // Batch / order outputs
  batchWeightGrams: Rational | null;
  netMassGrams: Rational | null;
  estimatedUnits: bigint | null;
  sellableUnits: bigint | null;
  unitsSource: UnitsSource | null;
  isZeroSellableUnits: boolean;
  totalCost: Rational | null;
  unitCost: Rational | null;
  // Commerçant MOQ check
  isBelowMoqSimulation: boolean;
  moqWarning: string | null;
  // Cost breakdown
  breakdown: CostBreakdownItem[];
  // Sales & margin
  sales: SalesResult;
  // Field validation errors
  errors: Record<string, string>;
  hasBlockingCostError: boolean;
}

export type ComparisonCellStatus = 'value' | 'missing' | 'uncalculable';

export interface ComparisonValue {
  status: ComparisonCellStatus;
  numeric?: Rational;
  integer?: bigint;
  formatted: string;
  isNegative?: boolean;
  note?: string;
}

export interface ComparisonRow {
  key: string;
  label: string;
  unitKind: 'currency' | 'integer' | 'percent';
  valueA: ComparisonValue;
  valueB: ComparisonValue;
  delta: ComparisonValue;
}
