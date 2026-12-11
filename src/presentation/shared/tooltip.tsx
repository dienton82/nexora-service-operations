import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { useContext } from 'react'
import type { PropsWithChildren, ReactElement } from 'react'
import { DialogPortalContext } from './dialog'

export function TooltipProvider({ children }: PropsWithChildren) {
  return <TooltipPrimitive.Provider delayDuration={350}>{children}</TooltipPrimitive.Provider>
}

export function Tooltip({ label, children }: { label: string; children: ReactElement }) {
  const container = useContext(DialogPortalContext)

  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal container={container}>
        <TooltipPrimitive.Content className="nexora-tooltip" sideOffset={7} collisionPadding={12}>
          {label}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}
