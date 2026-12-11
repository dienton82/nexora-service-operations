import * as SelectPrimitive from '@radix-ui/react-select'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useContext } from 'react'
import type { ComponentPropsWithRef } from 'react'
import { DialogPortalContext } from './dialog'

type SelectValue = string | number

export interface SelectOption<Value extends SelectValue> {
  value: Value
  label: string
  icon?: LucideIcon
  tone?: string
}

type TriggerProps = Pick<ComponentPropsWithRef<typeof SelectPrimitive.Trigger>,
  'id' | 'ref' | 'onBlur' | 'aria-invalid' | 'aria-describedby'>

interface SelectProps<Value extends SelectValue> extends TriggerProps {
  value: Value
  options: readonly SelectOption<Value>[]
  onValueChange: (value: Value) => void
  required?: boolean
}

function optionKey(value: SelectValue) {
  // Radix reserva el valor vacío. El prefijo también distingue las opciones numéricas y de texto.
  return typeof value + ':' + value
}

export function Select<Value extends SelectValue>({ value, options, onValueChange, required = false, ...trigger }: SelectProps<Value>) {
  const container = useContext(DialogPortalContext)
  const selected = options.find((option) => option.value === value)
  const SelectedIcon = selected?.icon

  return (
    <SelectPrimitive.Root value={optionKey(value)} required={required} onValueChange={(key) => {
      const option = options.find((item) => optionKey(item.value) === key)
      if (option) onValueChange(option.value)
    }}>
      <SelectPrimitive.Trigger className="nexora-select-trigger" data-tone={selected?.tone} {...trigger}>
        {SelectedIcon && <SelectedIcon className="nexora-select-option-icon" size={15} aria-hidden="true" />}
        <span className="nexora-select-value"><SelectPrimitive.Value /></span>
        <SelectPrimitive.Icon className="nexora-select-chevron" asChild>
          <ChevronDown size={16} aria-hidden="true" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal container={container}>
        <SelectPrimitive.Content className="nexora-select-content" position="popper" align="start"
          sideOffset={6} collisionPadding={12}>
          <SelectPrimitive.ScrollUpButton className="nexora-select-scroll">
            <ChevronUp size={15} aria-hidden="true" />
          </SelectPrimitive.ScrollUpButton>
          <SelectPrimitive.Viewport className="nexora-select-viewport">
            {options.map(({ value, label, icon: Icon, tone }) => (
              <SelectPrimitive.Item key={optionKey(value)} value={optionKey(value)}
                className="nexora-select-item" data-tone={tone}>
                {Icon && <Icon className="nexora-select-option-icon" size={15} aria-hidden="true" />}
                <SelectPrimitive.ItemText>{label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="nexora-select-check">
                  <Check size={16} aria-hidden="true" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
          <SelectPrimitive.ScrollDownButton className="nexora-select-scroll">
            <ChevronDown size={15} aria-hidden="true" />
          </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}
