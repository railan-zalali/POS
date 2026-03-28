import type { ProductWithRelations } from '@/hooks/useProducts'
import type { StockOpnameDraftItem } from '@/types/app'

export function pickOpnameUnit(product: ProductWithRelations): {
  unitId: string
  unitName: string
} | null {
  const selected =
    product.product_units.find((unit) => unit.is_base_unit) ??
    product.product_units[0]

  if (!selected) return null

  return {
    unitId: selected.unit_id,
    unitName: selected.units?.name ?? 'unit',
  }
}

export function mapProductsToStockOpnameItems(
  products: ProductWithRelations[],
): StockOpnameDraftItem[] {
  return products
    .filter((product) => product.is_active !== false)
    .map((product) => {
      const unit = pickOpnameUnit(product)

      return {
        productId: product.id,
        productCode: product.code,
        productName: product.name,
        unitId: unit?.unitId ?? '',
        unitName: unit?.unitName ?? 'unit',
        systemStock: Number(product.current_stock ?? 0),
        actualStock: Number(product.current_stock ?? 0),
        notes: '',
      }
    })
}

export function summarizeStockOpnameItems(
  items: Array<{ systemStock: number; actualStock: number }>,
) {
  const totalDifference = items.reduce(
    (sum, item) => sum + (Number(item.actualStock) - Number(item.systemStock)),
    0,
  )

  const positiveCount = items.filter(
    (item) => Number(item.actualStock) > Number(item.systemStock),
  ).length
  const negativeCount = items.filter(
    (item) => Number(item.actualStock) < Number(item.systemStock),
  ).length
  const zeroCount = items.length - positiveCount - negativeCount

  return {
    totalDifference,
    positiveCount,
    negativeCount,
    zeroCount,
  }
}
