import {Alert01Icon} from '@hugeicons/react'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import * as React from 'react'

import {cn} from '@/utils/misc/misc'

export const TooltipContentClassName =
	'max-w-[90vw] sm:max-w-[500px] z-50 overflow-hidden shadow-lg border rounded-md bg-white px-3 py-1.5 text-xs text-foreground animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2'
export const TooltipContentDefaultSideOffset = 4

const TooltipProvider = TooltipPrimitive.Provider

const Tooltip = TooltipPrimitive.Root

const TooltipTrigger = TooltipPrimitive.Trigger

const TooltipArrow = TooltipPrimitive.Arrow

const TooltipContent = React.forwardRef<
	React.ElementRef<typeof TooltipPrimitive.Content>,
	React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content> & {
		type?: 'default' | 'warning' | 'error'
	}
>(
	(
		{
			className,
			children,
			type,
			sideOffset = TooltipContentDefaultSideOffset,
			...props
		},
		ref,
	) => (
		<TooltipPrimitive.Portal>
			<TooltipPrimitive.Content
				ref={ref}
				{...props}
				sideOffset={sideOffset}
				className={cn(TooltipContentClassName, className)}
			>
				<div className="flex items-center gap-1">
					{type === 'warning' ? (
						<Alert01Icon className="size-4 text-warning" />
					) : type === 'error' ? (
						<Alert01Icon className="size-4 text-destructive" />
					) : null}
					{children}
				</div>
			</TooltipPrimitive.Content>
		</TooltipPrimitive.Portal>
	),
)
TooltipContent.displayName = TooltipPrimitive.Content.displayName

export {Tooltip, TooltipArrow, TooltipContent, TooltipProvider, TooltipTrigger}
