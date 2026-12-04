export type PaymentMethod = 'tarjeta' | 'efectivo' | 'bizum' | 'pendiente';

export type OrderStatus =
  | 'pendiente'
  | 'en_preparacion'
  | 'listo'
  | 'entregado';

export type DiscountType = 'percent' | 'fixed' | 'bogo' | 'second_half';

export type MaterialKind = 'fruta' | 'topping_duro' | 'topping_blando' | 'otro';

export interface EventMaterialUsed {
  id: string;
  materialId?: string;
  name: string;
  quantity: number;
  unit: string;
  /** Precio por unidad */
  unitPrice: number;
}

export interface Event {
  id: string;
  name: string;
  /** Fecha de inicio (YYYY-MM-DD) */
  date: string;
  /** Fecha de fin inclusive (YYYY-MM-DD). Si falta, = date */
  endDate: string;
  place: string;
  cost: number;
  createdAt: string;
  /** Materia prima gastada en el evento */
  materialsUsed: EventMaterialUsed[];
  /** Explicitly enable online orders within the event date range. */
  onlineOrdersEnabled?: boolean;
  onlineOpensAt?: number;
  onlineClosesAt?: number;
}

/** Receta de producto (nombre + ingredientes). Sin precio ni tamaño. */
export interface ProductRecipe {
  id: string;
  name: string;
  description?: string;
  ingredients: string[];
  /**
   * bowl = açaí configurable; simple = bebida/producto sin toppings (agua, refresco, café…).
   * Por defecto: bowl.
   */
  kind?: 'bowl' | 'simple';
  /** Imagen del producto (data URL o ruta) para el picker de pedido. */
  imageUrl?: string;
  /** Precio unitario cuando kind=simple. */
  unitPrice?: number;
}

/** Tamaño global: ml + precio (afecta a todas las líneas con ese ml). */
export interface BowlSize {
  id: string;
  ml: number;
  price: number;
  /** Etiqueta opcional (p. ej. "Ud." para productos simples). */
  label?: string;
}

/** Línea de catálogo vendible = receta × tamaño. */
export interface Product {
  id: string;
  recipeId: string;
  sizeId: string;
}

/** Producto resuelto para UI y pedidos. */
export interface ResolvedProduct {
  id: string;
  recipeId: string;
  sizeId: string;
  name: string;
  description: string;
  ingredients: string[];
  size: number;
  price: number;
  kind: 'bowl' | 'simple';
  imageUrl?: string;
  sizeLabel?: string;
}

export interface Material {
  id: string;
  name: string;
  price: number;
  unit?: string;
  kind: MaterialKind;
}

export interface Promotion {
  id: string;
  name: string;
  type: DiscountType;
  value: number;
  description?: string;
}

export interface OrderLine {
  productId: string;
  productName: string;
  quantity: number;
  /** Precio final unitario tras descuento de línea (IVA incl.). */
  unitPrice: number;
  /** Precio antes del descuento de línea. */
  baseUnitPrice?: number;
  /** Descuento aplicado a esta línea (importe). */
  lineDiscount?: number;
  /** Promoción de sistema aplicada a esta línea. */
  promotionId?: string;
  promotionName?: string;
  /** Foto de los ingredientes elegidos en el momento de crear el pedido. */
  ingredients?: string[];
  /** Tipo de cada topping al guardar el pedido, aunque el catálogo cambie. */
  toppingKinds?: Record<string, Exclude<MaterialKind, 'otro'>>;
  /** La receta preestablecida se modificó para este bowl. */
  customized?: boolean;
  /** Tamaño del bowl en ml (350 o 500). */
  size?: number;
}

export interface Order {
  id: string;
  number: number;
  eventId: string;
  customerName: string;
  customerEmail?: string;
  lines: OrderLine[];
  subtotal: number;
  discount: number;
  total: number;
  promotionId?: string;
  promotionName?: string;
  paymentMethod: PaymentMethod;
  paid: boolean;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  deliveredAt?: string;
}

export interface AppData {
  events: Event[];
  recipes: ProductRecipe[];
  sizes: BowlSize[];
  products: Product[];
  materials: Material[];
  promotions: Promotion[];
  orders: Order[];
  orderCounter: Record<string, number>;
}
