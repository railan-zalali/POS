'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { nanoid } from 'nanoid'
import type { CartItem, CartState, DraftTransaction } from '@/types/app'

function calculateItemSubtotal(
  quantity: number,
  unitPrice: number,
  discountPercent: number,
  discountAmount: number,
) {
  const percentDiscount = (quantity * unitPrice * discountPercent) / 100
  return Math.max(0, quantity * unitPrice - percentDiscount - discountAmount)
}

function resolveBaseQuantity(item: Pick<CartItem, 'quantity' | 'unitFactor' | 'baseQuantity'>) {
  if (typeof item.baseQuantity === 'number') return item.baseQuantity
  return item.quantity * (item.unitFactor ?? 1)
}

interface CartStore extends CartState {
  // Actions
  addItem: (item: Omit<CartItem, 'id'>) => void
  removeItem: (itemId: string) => void
  updateQuantity: (itemId: string, quantity: number) => void
  updateDiscount: (itemId: string, discountPercent: number, discountAmount: number) => void
  updatePrice: (itemId: string, price: number) => void
  setCustomer: (id: string | undefined, name: string | undefined) => void
  setDiscountTotal: (discount: number, type: 'percent' | 'nominal') => void
  setNotes: (notes: string) => void
  clearCart: () => void

  // Computed
  getSubtotal: () => number
  getDiscountAmount: () => number
  getTaxAmount: (taxRate: number, taxEnabled: boolean) => number
  getTotal: (taxRate?: number, taxEnabled?: boolean) => number
  getItemCount: () => number

  // Draft management
  drafts: DraftTransaction[]
  saveDraft: (name?: string) => void
  loadDraft: (draftId: string) => void
  deleteDraft: (draftId: string) => void
}

const initialState: CartState = {
  items: [],
  customerId: undefined,
  customerName: undefined,
  discountTotal: 0,
  discountType: 'nominal',
  notes: undefined,
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      ...initialState,
      drafts: [],

      addItem: (itemData) => {
        const { items } = get()
        const existing = items.find(
          (i) => i.productId === itemData.productId && i.unitId === itemData.unitId
        )

        if (existing) {
          const newQty = existing.quantity + itemData.quantity
          const subtotal = calculateItemSubtotal(
            newQty,
            existing.unitPrice,
            existing.discountPercent,
            existing.discountAmount,
          )
          set({
            items: items.map((i) =>
              i.id === existing.id
                ? {
                    ...i,
                    quantity: newQty,
                    baseQuantity:
                      resolveBaseQuantity(i) + resolveBaseQuantity(itemData as CartItem),
                    unitFactor: i.unitFactor ?? itemData.unitFactor ?? 1,
                    subtotal,
                  }
                : i
            ),
          })
        } else {
          const id = nanoid()
          const unitFactor = itemData.unitFactor ?? 1
          const baseQuantity =
            itemData.baseQuantity ?? itemData.quantity * unitFactor
          const subtotal = calculateItemSubtotal(
            itemData.quantity,
            itemData.unitPrice,
            itemData.discountPercent,
            itemData.discountAmount,
          )
          set({
            items: [
              ...items,
              {
                ...itemData,
                id,
                unitFactor,
                baseQuantity,
                subtotal,
              },
            ],
          })
        }
      },

      removeItem: (itemId) => {
        set({ items: get().items.filter((i) => i.id !== itemId) })
      },

      updateQuantity: (itemId, quantity) => {
        set({
          items: get().items.map((i) => {
            if (i.id !== itemId) return i
            const unitFactor = i.unitFactor ?? 1
            const subtotal = calculateItemSubtotal(
              quantity,
              i.unitPrice,
              i.discountPercent,
              i.discountAmount,
            )
            return {
              ...i,
              quantity,
              baseQuantity: quantity * unitFactor,
              unitFactor,
              subtotal,
            }
          }),
        })
      },

      updateDiscount: (itemId, discountPercent, discountAmount) => {
        set({
          items: get().items.map((i) => {
            if (i.id !== itemId) return i
            const subtotal = calculateItemSubtotal(
              i.quantity,
              i.unitPrice,
              discountPercent,
              discountAmount,
            )
            return {
              ...i,
              discountPercent,
              discountAmount,
              subtotal,
            }
          }),
        })
      },

      updatePrice: (itemId, price) => {
        set({
          items: get().items.map((i) => {
            if (i.id !== itemId) return i
            const subtotal = calculateItemSubtotal(
              i.quantity,
              price,
              i.discountPercent,
              i.discountAmount,
            )
            return { ...i, unitPrice: price, subtotal }
          }),
        })
      },

      setCustomer: (id, name) =>
        set({ customerId: id, customerName: name }),

      setDiscountTotal: (discount, type) =>
        set({ discountTotal: discount, discountType: type }),

      setNotes: (notes) => set({ notes }),

      clearCart: () =>
        set({
          items: [],
          customerId: undefined,
          customerName: undefined,
          discountTotal: 0,
          discountType: 'nominal',
          notes: undefined,
        }),

      getSubtotal: () =>
        get().items.reduce((sum, item) => sum + item.subtotal, 0),

      getDiscountAmount: () => {
        const { discountTotal, discountType } = get()
        const subtotal = get().getSubtotal()
        if (discountType === 'percent') {
          return (subtotal * discountTotal) / 100
        }
        return discountTotal
      },

      getTaxAmount: (taxRate, taxEnabled) => {
        if (!taxEnabled) return 0
        const subtotalAfterDiscount =
          get().getSubtotal() - get().getDiscountAmount()
        return (subtotalAfterDiscount * taxRate) / 100
      },

      getTotal: (taxRate = 0, taxEnabled = false) => {
        const subtotal = get().getSubtotal()
        const discount = get().getDiscountAmount()
        const tax = get().getTaxAmount(taxRate, taxEnabled)
        return Math.max(0, subtotal - discount + tax)
      },

      getItemCount: () =>
        get().items.reduce((sum, item) => sum + item.quantity, 0),

      saveDraft: (name) => {
        const { items, customerId, customerName, discountTotal, notes, drafts } = get()
        if (items.length === 0) return

        const draft: DraftTransaction = {
          id: nanoid(),
          draftName: name,
          customerId,
          customerName,
          items,
          discountTotal,
          notes,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }

        // Max 5 drafts
        const newDrafts = [draft, ...drafts].slice(0, 5)
        set({ drafts: newDrafts })
        get().clearCart()
      },

      loadDraft: (draftId) => {
        const { drafts } = get()
        const draft = drafts.find((d) => d.id === draftId)
        if (!draft) return

        set({
          items: draft.items,
          customerId: draft.customerId,
          customerName: draft.customerName,
          discountTotal: draft.discountTotal,
          notes: draft.notes,
          drafts: drafts.filter((d) => d.id !== draftId),
        })
      },

      deleteDraft: (draftId) => {
        set({ drafts: get().drafts.filter((d) => d.id !== draftId) })
      },
    }),
    {
      name: 'cart-store',
    }
  )
)
