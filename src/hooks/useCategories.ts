'use client'

import { useState, useCallback, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Tables, TablesInsert, TablesUpdate } from '@/types/app'

export type Category = Tables<'categories'>
export type CategoryInsert = TablesInsert<'categories'>
export type CategoryUpdate = TablesUpdate<'categories'>

interface UseCategoriesReturn {
  categories: Category[]
  activeCategories: Category[]
  isLoading: boolean
  error: string | null
  fetchCategories: () => Promise<void>
  createCategory: (data: CategoryInsert) => Promise<boolean>
  updateCategory: (id: string, data: CategoryUpdate) => Promise<boolean>
  deleteCategory: (id: string) => Promise<boolean>
}

export function useCategories(): UseCategoriesReturn {
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchCategories = useCallback(async (): Promise<void> => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      const { data, error: fetchError } = await supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true })

      if (fetchError) {
        console.error('[useCategories] fetchCategories error:', fetchError.message)
        setError(fetchError.message)
        return
      }

      setCategories(data ?? [])
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal mengambil data kategori'
      console.error('[useCategories] fetchCategories unexpected error:', err)
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const createCategory = useCallback(async (data: CategoryInsert): Promise<boolean> => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      // Check for duplicate code
      const { data: existing, error: checkError } = await supabase
        .from('categories')
        .select('id')
        .eq('code', data.code)
        .maybeSingle()

      if (checkError) {
        console.error('[useCategories] createCategory check error:', checkError.message)
        setError(checkError.message)
        return false
      }

      if (existing) {
        setError(`Kode kategori "${data.code}" sudah digunakan`)
        return false
      }

      const { error: insertError } = await supabase
        .from('categories')
        .insert(data)

      if (insertError) {
        console.error('[useCategories] createCategory insert error:', insertError.message)
        setError(insertError.message)
        return false
      }

      await fetchCategories()
      return true
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal membuat kategori'
      console.error('[useCategories] createCategory unexpected error:', err)
      setError(message)
      return false
    } finally {
      setIsLoading(false)
    }
  }, [fetchCategories])

  const updateCategory = useCallback(
    async (id: string, data: CategoryUpdate): Promise<boolean> => {
      const supabase = createClient()
      setIsLoading(true)
      setError(null)

      try {
        // If updating code, check for duplicate
        if (data.code) {
          const { data: existing, error: checkError } = await supabase
            .from('categories')
            .select('id')
            .eq('code', data.code)
            .neq('id', id)
            .maybeSingle()

          if (checkError) {
            console.error('[useCategories] updateCategory check error:', checkError.message)
            setError(checkError.message)
            return false
          }

          if (existing) {
            setError(`Kode kategori "${data.code}" sudah digunakan`)
            return false
          }
        }

        const { error: updateError } = await supabase
          .from('categories')
          .update({ ...data, updated_at: new Date().toISOString() })
          .eq('id', id)

        if (updateError) {
          console.error('[useCategories] updateCategory error:', updateError.message)
          setError(updateError.message)
          return false
        }

        await fetchCategories()
        return true
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Gagal mengupdate kategori'
        console.error('[useCategories] updateCategory unexpected error:', err)
        setError(message)
        return false
      } finally {
        setIsLoading(false)
      }
    },
    [fetchCategories]
  )

  const deleteCategory = useCallback(async (id: string): Promise<boolean> => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      // Check if any products are using this category
      const { count, error: countError } = await supabase
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('category_id', id)

      if (countError) {
        console.error('[useCategories] deleteCategory count error:', countError.message)
        setError(countError.message)
        return false
      }

      if (count && count > 0) {
        setError(
          `Kategori tidak dapat dihapus karena masih digunakan oleh ${count} produk`
        )
        return false
      }

      const { error: deleteError } = await supabase
        .from('categories')
        .delete()
        .eq('id', id)

      if (deleteError) {
        console.error('[useCategories] deleteCategory error:', deleteError.message)
        setError(deleteError.message)
        return false
      }

      setCategories((prev) => prev.filter((c) => c.id !== id))
      return true
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menghapus kategori'
      console.error('[useCategories] deleteCategory unexpected error:', err)
      setError(message)
      return false
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  const activeCategories = categories.filter((c) => c.is_active === true)

  return {
    categories,
    activeCategories,
    isLoading,
    error,
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
  }
}
