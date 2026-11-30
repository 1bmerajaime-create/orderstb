import type { Material, MaterialKind, OrderLine } from '../types';

export const SOLID_TOPPINGS = [
  'Granola',
  'Almendra crocanti',
  'Lotus',
  'Coco rallado',
  'Galleta',
  'Choco chips',
] as const;

export const EXTRA_SOLID_TOPPINGS = ['Coco rallado', 'Choco chips'] as const;

export function isExtraSolid(name: string): boolean {
  return (EXTRA_SOLID_TOPPINGS as readonly string[]).includes(name);
}

export const SOFT_TOPPINGS = [
  'Crema de cacahuete',
  'Miel',
  'Caramelo',
  'Crema de pistacho',
] as const;

export const FRUITS = ['Plátano', 'Mango', 'Fresa', 'Arándanos'] as const;

export const PISTACHIO = 'Crema de pistacho';
export const WHEY = 'Proteína whey';
export const CUSTOM_PRODUCT_ID = 'prod-custom';
export const CUSTOM_PRODUCT_PREFIX = 'prod-custom';

export function isCustomProduct(
  product: { id: string; name?: string } | string,
): boolean {
  if (typeof product === 'string') {
    return (
      product === CUSTOM_PRODUCT_ID || product.startsWith(`${CUSTOM_PRODUCT_PREFIX}-`)
    );
  }
  return (
    isCustomProduct(product.id) ||
    /crea\s+tu\s+a[cç]a[ií]/i.test(product.name || '')
  );
}

export const FREE_INGREDIENTS = 4;
export const EXTRA_TOPPING_PRICE = 1;
export const PISTACHIO_SURCHARGE = 1;
export const WHEY_PRICE = 1.5;

export type LineDiscountType = 'none' | 'percent' | 'fixed';

export interface BowlConfig {
  solids: string[];
  softs: string[];
  fruits: string[];
  whey: boolean;
}

export type ToppingKind = Exclude<MaterialKind, 'otro'>;

export function toppingKind(name: string, materials: Material[] = []): ToppingKind | undefined {
  const material = materials.find((item) => item.name === name);
  if (material) return material.kind === 'otro' ? undefined : material.kind;
  if ((SOLID_TOPPINGS as readonly string[]).includes(name)) return 'topping_duro';
  if ((SOFT_TOPPINGS as readonly string[]).includes(name)) return 'topping_blando';
  if ((FRUITS as readonly string[]).includes(name)) return 'fruta';
  return undefined;
}

/** Opciones del catálogo, con compatibilidad para los ingredientes originales. */
export function toppingOptions(materials: Material[]): Omit<BowlConfig, 'whey'> {
  const names = [...new Set([
    ...SOLID_TOPPINGS, ...SOFT_TOPPINGS, ...FRUITS,
    ...materials.map((material) => material.name),
  ])];
  return {
    solids: names.filter((name) => toppingKind(name, materials) === 'topping_duro'),
    softs: names.filter((name) => toppingKind(name, materials) === 'topping_blando'),
    fruits: names.filter((name) => toppingKind(name, materials) === 'fruta'),
  };
}

export function parseRecipe(
  ingredients: string[],
  materials: Material[] = [],
  kinds: Partial<Record<string, ToppingKind>> = {},
): BowlConfig {
  const kind = (name: string) => kinds[name] || toppingKind(name, materials);
  return {
    solids: ingredients.filter((name) => kind(name) === 'topping_duro'),
    softs: ingredients.filter((name) => kind(name) === 'topping_blando'),
    fruits: ingredients.filter((name) => kind(name) === 'fruta'),
    whey: ingredients.includes(WHEY),
  };
}

export function parseOrderLine(line: OrderLine, materials: Material[] = [], fallback: string[] = []): BowlConfig {
  return parseRecipe(line.ingredients?.length ? line.ingredients : fallback, materials, line.toppingKinds);
}

export function bowlIngredients(config: BowlConfig): string[] {
  return [
    'Açaí',
    ...config.solids,
    ...config.softs,
    ...config.fruits,
    ...(config.whey ? [WHEY] : []),
  ];
}

/** La base de açaí y la proteína no consumen el cupo de ingredientes. */
export function toppingCount(config: BowlConfig): number {
  return config.solids.length + config.softs.length + config.fruits.length;
}

export function extraToppingsCount(config: BowlConfig): number {
  return Math.max(0, toppingCount(config) - FREE_INGREDIENTS);
}

/** Coste de añadir una opción o ahorro al quitar una opción seleccionada. */
export function toppingFee(
  config: BowlConfig,
  group: 'solids' | 'softs' | 'fruits',
  name: string,
): number {
  const next = { ...config, [group]: toggleInList(config[group], name) };
  return Math.round(Math.abs(bowlSurcharges(next).total - bowlSurcharges(config).total) * 100) / 100;
}

export function bowlSurcharges(config: BowlConfig): {
  extras: number;
  pistachio: number;
  whey: number;
  total: number;
} {
  const extras = extraToppingsCount(config) * EXTRA_TOPPING_PRICE;
  const pistachio = config.softs.includes(PISTACHIO) ? PISTACHIO_SURCHARGE : 0;
  const whey = config.whey ? WHEY_PRICE : 0;
  return {
    extras,
    pistachio,
    whey,
    total: extras + pistachio + whey,
  };
}

export function bowlGrossPrice(basePrice: number, config: BowlConfig): number {
  return Math.round((basePrice + bowlSurcharges(config).total) * 100) / 100;
}

export function lineDiscountAmount(
  gross: number,
  type: LineDiscountType,
  value: number,
): number {
  if (type === 'none' || !value) return 0;
  if (type === 'percent') {
    return Math.min(gross, Math.round(((gross * value) / 100) * 100) / 100);
  }
  return Math.min(gross, Math.round(value * 100) / 100);
}

export function bowlNetPrice(
  basePrice: number,
  config: BowlConfig,
  discountType: LineDiscountType,
  discountValue: number,
): number {
  const gross = bowlGrossPrice(basePrice, config);
  return Math.round((gross - lineDiscountAmount(gross, discountType, discountValue)) * 100) / 100;
}

/** Ya no exige cupo mínimo; cualquier configuración se puede pedir. */
export function isBowlComplete(_config: BowlConfig): boolean {
  return true;
}

export function toggleInList(list: string[], option: string): string[] {
  if (list.includes(option)) return list.filter((item) => item !== option);
  return [...list, option];
}
