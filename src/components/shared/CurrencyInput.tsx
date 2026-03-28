'use client'

import { useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { formatNumber } from '@/lib/utils/currency'

interface CurrencyInputProps {
  value: number
  onChange: (value: number) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  prefix?: string
  min?: number
  max?: number
  id?: string
  name?: string
}

export function CurrencyInput({
  value,
  onChange,
  placeholder = '0',
  disabled = false,
  className,
  prefix = 'Rp',
  min,
  max,
  id,
  name,
}: CurrencyInputProps) {
  const [isFocused, setIsFocused] = useState(false)
  const [rawInput, setRawInput] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  // While focused: show bare digits the user typed.
  // While blurred : show "Rp 150.000" (or empty when value === 0).
  const displayValue = isFocused
    ? rawInput
    : value === 0
    ? ''
    : `${prefix} ${formatNumber(value)}`

  // ── Event handlers ──────────────────────────────────────────────────────────

  const handleFocus = () => {
    setIsFocused(true)
    // Pre-populate with existing value so user can edit without re-typing
    setRawInput(value === 0 ? '' : String(value))
    // Select all text on focus for easy overwrite
    requestAnimationFrame(() => inputRef.current?.select())
  }

  const handleBlur = () => {
    setIsFocused(false)

    const digits = rawInput.replace(/\D/g, '')
    let parsed = digits === '' ? 0 : parseInt(digits, 10)

    // Clamp to min / max when provided
    if (min !== undefined) parsed = Math.max(min, parsed)
    if (max !== undefined) parsed = Math.min(max, parsed)

    onChange(parsed)
    setRawInput('')
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Strip everything except digits — no decimals, no negatives (unless min < 0)
    const digitsOnly = e.target.value.replace(/\D/g, '')
    setRawInput(digitsOnly)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Always allow browser / OS shortcuts (copy, paste, select-all, …)
    if (e.ctrlKey || e.metaKey) return

    // Allow navigation & editing keys
    const allowedKeys = [
      'Backspace',
      'Delete',
      'Tab',
      'Escape',
      'Enter',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
    ]
    if (allowedKeys.includes(e.key)) return

    // Block any non-digit character
    if (!/^\d$/.test(e.key)) {
      e.preventDefault()
    }
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text')
    const digitsOnly = pasted.replace(/\D/g, '')
    if (!digitsOnly) return

    // Insert at cursor position
    const input = inputRef.current
    if (!input) {
      setRawInput(digitsOnly)
      return
    }

    const start = input.selectionStart ?? rawInput.length
    const end = input.selectionEnd ?? rawInput.length
    const next = rawInput.slice(0, start) + digitsOnly + rawInput.slice(end)
    setRawInput(next)
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <Input
      ref={inputRef}
      id={id}
      name={name}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      disabled={disabled}
      placeholder={`${prefix} ${placeholder}`}
      value={displayValue}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      className={cn('text-right tabular-nums', className)}
    />
  )
}
