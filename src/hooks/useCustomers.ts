'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Tables, TablesInsert, TablesUpdate } from '@/types/app'

export type Customer = Tables<'customers'>
export type CustomerInsert = TablesInsert<'customers'>
export type CustomerUpdate = TablesUpdate<'customers'>
export type SaleTransaction = Tables<'sales_transactions'>

export interface CustomerFilters {
  search?: string
  regency?: string
  isActive?: boolean
}

export interface CustomerWithStats extends Customer {
  total_transactions?: number
  total_spent?: number
}

export function useCustomers() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchCustomers = useCallback(async (filters?: CustomerFilters): Promise<void> => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      let query = supabase.from('customers').select('*').order('name', { ascending: true })

      if (filters?.search) {
        const term = filters.search
        query = query.or(
          `name.ilike.%${term}%,code.ilike.%${term}%,phone.ilike.%${term}%,nik.ilike.%${term}%,email.ilike.%${term}%`,
        )
      }

      if (filters?.regency) {
        query = query.ilike('regency', `%${filters.regency}%`)
      }

      if (filters?.isActive !== undefined) {
        query = query.eq('is_active', filters.isActive)
      }

      const { data, error: fetchError } = await query

      if (fetchError) {
        console.error('[useCustomers] fetchCustomers:', fetchError.message)
        setError(fetchError.message)
        return
      }

      setCustomers(data ?? [])
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat data pelanggan'
      console.error('[useCustomers] fetchCustomers unexpected:', err)
      setError(msg)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const getCustomer = useCallback(async (id: string): Promise<Customer | null> => {
    const supabase = createClient()
    try {
      const { data, error: fetchError } = await supabase
        .from('customers')
        .select('*')
        .eq('id', id)
        .single()

      if (fetchError) {
        console.error('[useCustomers] getCustomer:', fetchError.message)
        return null
      }

      return data
    } catch (err) {
      console.error('[useCustomers] getCustomer unexpected:', err)
      return null
    }
  }, [])

  const createCustomer = useCallback(async (data: CustomerInsert): Promise<boolean> => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      if (data.nik) {
        const { data: existing, error: nikCheckError } = await supabase
          .from('customers')
          .select('id')
          .eq('nik', data.nik)
          .maybeSingle()

        if (nikCheckError) {
          console.error('[useCustomers] createCustomer NIK check:', nikCheckError.message)
          setError(nikCheckError.message)
          return false
        }

        if (existing) {
          setError(`NIK "${data.nik}" sudah terdaftar untuk pelanggan lain`)
          return false
        }
      }

      if (data.phone) {
        const { data: existingPhone, error: phoneCheckError } = await supabase
          .from('customers')
          .select('id')
          .eq('phone', data.phone)
          .maybeSingle()

        if (phoneCheckError) {
          console.error('[useCustomers] createCustomer phone check:', phoneCheckError.message)
          setError(phoneCheckError.message)
          return false
        }

        if (existingPhone) {
          setError(`Nomor telepon "${data.phone}" sudah terdaftar untuk pelanggan lain`)
          return false
        }
      }

      const { error: insertError } = await supabase.from('customers').insert({
        ...data,
        outstanding_balance: data.outstanding_balance ?? 0,
        credit_limit: data.credit_limit ?? 0,
        is_active: data.is_active ?? true,
      })

      if (insertError) {
        console.error('[useCustomers] createCustomer insert:', insertError.message)
        setError(insertError.message)
        return false
      }

      await fetchCustomers()
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat pelanggan'
      console.error('[useCustomers] createCustomer unexpected:', err)
      setError(msg)
      return false
    } finally {
      setIsLoading(false)
    }
  }, [fetchCustomers])

  const updateCustomer = useCallback(async (id: string, data: CustomerUpdate): Promise<boolean> => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      if (data.nik) {
        const { data: existing, error: nikCheckError } = await supabase
          .from('customers')
          .select('id')
          .eq('nik', data.nik)
          .neq('id', id)
          .maybeSingle()

        if (nikCheckError) {
          console.error('[useCustomers] updateCustomer NIK check:', nikCheckError.message)
          setError(nikCheckError.message)
          return false
        }

        if (existing) {
          setError(`NIK "${data.nik}" sudah terdaftar untuk pelanggan lain`)
          return false
        }
      }

      if (data.phone) {
        const { data: existingPhone, error: phoneCheckError } = await supabase
          .from('customers')
          .select('id')
          .eq('phone', data.phone)
          .neq('id', id)
          .maybeSingle()

        if (phoneCheckError) {
          console.error('[useCustomers] updateCustomer phone check:', phoneCheckError.message)
          setError(phoneCheckError.message)
          return false
        }

        if (existingPhone) {
          setError(`Nomor telepon "${data.phone}" sudah terdaftar untuk pelanggan lain`)
          return false
        }
      }

      const { error: updateError } = await supabase
        .from('customers')
        .update({ ...data, updated_at: new Date().toISOString() })
        .eq('id', id)

      if (updateError) {
        console.error('[useCustomers] updateCustomer:', updateError.message)
        setError(updateError.message)
        return false
      }

      setCustomers((prev) =>
        prev.map((customer) =>
          customer.id === id
            ? { ...customer, ...data, updated_at: new Date().toISOString() }
            : customer,
        ),
      )
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memperbarui pelanggan'
      console.error('[useCustomers] updateCustomer unexpected:', err)
      setError(msg)
      return false
    } finally {
      setIsLoading(false)
    }
  }, [])

  const deleteCustomer = useCallback(async (id: string): Promise<boolean> => {
    const supabase = createClient()
    setIsLoading(true)
    setError(null)

    try {
      const { error: updateError } = await supabase
        .from('customers')
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)

      if (updateError) {
        console.error('[useCustomers] deleteCustomer:', updateError.message)
        setError(updateError.message)
        return false
      }

      setCustomers((prev) =>
        prev.map((customer) =>
          customer.id === id
            ? { ...customer, is_active: false, updated_at: new Date().toISOString() }
            : customer,
        ),
      )
      return true
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menonaktifkan pelanggan'
      console.error('[useCustomers] deleteCustomer unexpected:', err)
      setError(msg)
      return false
    } finally {
      setIsLoading(false)
    }
  }, [])

  const getCustomerTransactions = useCallback(async (customerId: string): Promise<SaleTransaction[]> => {
    const supabase = createClient()
    try {
      const { data, error: fetchError } = await supabase
        .from('sales_transactions')
        .select('*')
        .eq('customer_id', customerId)
        .order('transaction_date', { ascending: false })

      if (fetchError) {
        console.error('[useCustomers] getCustomerTransactions:', fetchError.message)
        return []
      }

      return data ?? []
    } catch (err) {
      console.error('[useCustomers] getCustomerTransactions unexpected:', err)
      return []
    }
  }, [])

  const updateOutstandingBalance = useCallback(async (customerId: string, amount: number): Promise<boolean> => {
    const supabase = createClient()
    try {
      const { data: customer, error: fetchError } = await supabase
        .from('customers')
        .select('outstanding_balance, credit_limit')
        .eq('id', customerId)
        .single()

      if (fetchError || !customer) {
        console.error('[useCustomers] updateOutstandingBalance fetch:', fetchError?.message)
        return false
      }

      const currentBalance = customer.outstanding_balance ?? 0
      const newBalance = currentBalance + amount
      const finalBalance = Math.max(0, newBalance)

      const { error: updateError } = await supabase
        .from('customers')
        .update({
          outstanding_balance: finalBalance,
          updated_at: new Date().toISOString(),
        })
        .eq('id', customerId)

      if (updateError) {
        console.error('[useCustomers] updateOutstandingBalance update:', updateError.message)
        return false
      }

      setCustomers((prev) =>
        prev.map((customer) =>
          customer.id === customerId
            ? { ...customer, outstanding_balance: finalBalance, updated_at: new Date().toISOString() }
            : customer,
        ),
      )

      return true
    } catch (err) {
      console.error('[useCustomers] updateOutstandingBalance unexpected:', err)
      return false
    }
  }, [])

  const checkCreditLimit = useCallback(
    async (
      customerId: string,
      additionalAmount: number,
    ): Promise<{ allowed: boolean; availableCredit: number; message?: string }> => {
      const supabase = createClient()
      try {
        const { data, error: fetchError } = await supabase
          .from('customers')
          .select('credit_limit, outstanding_balance, name')
          .eq('id', customerId)
          .single()

        if (fetchError || !data) {
          return { allowed: false, availableCredit: 0, message: 'Pelanggan tidak ditemukan' }
        }

        const creditLimit = data.credit_limit ?? 0
        const outstanding = data.outstanding_balance ?? 0

        if (creditLimit === 0) {
          return { allowed: true, availableCredit: 0 }
        }

        const availableCredit = creditLimit - outstanding
        const allowed = additionalAmount <= availableCredit

        return {
          allowed,
          availableCredit,
          message: allowed
            ? undefined
            : `Batas kredit tidak mencukupi. Tersedia: Rp ${availableCredit.toLocaleString('id-ID')}, dibutuhkan: Rp ${additionalAmount.toLocaleString('id-ID')}`,
        }
      } catch (err) {
        console.error('[useCustomers] checkCreditLimit unexpected:', err)
        return { allowed: false, availableCredit: 0, message: 'Terjadi kesalahan saat memeriksa batas kredit' }
      }
    },
    [],
  )

  useEffect(() => {
    fetchCustomers()
  }, [fetchCustomers])

  const activeCustomers = customers.filter((customer) => customer.is_active === true)

  return {
    customers,
    activeCustomers,
    isLoading,
    error,
    fetchCustomers,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    getCustomer,
    getCustomerTransactions,
    updateOutstandingBalance,
    checkCreditLimit,
  }
}
