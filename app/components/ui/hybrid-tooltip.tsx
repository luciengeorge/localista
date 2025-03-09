import {Alert01Icon} from '@hugeicons/react'
import type {
	PopoverContentProps,
	PopoverProps,
	PopoverTriggerProps,
} from '@radix-ui/react-popover'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import type {
	TooltipContentProps,
	TooltipProps,
	TooltipTriggerProps,
} from '@radix-ui/react-tooltip'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import * as React from 'react'
import {useTouch} from '~/providers/touch-provider'
import {cn} from '~/utils/misc'

const contentClassName =
	'flex items-center gap-1 z-50 overflow-hidden border rounded-md bg-white px-3 py-1.5 text-xs text-foreground animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2'

const Popover = PopoverPrimitive.Root
const PopoverTrigger = React.forwardRef<
	React.ElementRef<typeof PopoverPrimitive.Trigger>,
	React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Trigger>
>(({className, ...props}, ref) => (
	<PopoverPrimitive.Trigger
		ref={ref}
		{...props}
		className={cn('text-foreground', className)}
	/>
))
PopoverTrigger.displayName = 'PopoverTrigger'

const PopoverContent = React.forwardRef<
	React.ElementRef<typeof PopoverPrimitive.Content>,
	React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content> & {
		type?: 'default' | 'warning' | 'error'
		container?: HTMLElement | null
	}
>(
	(
		{
			className,
			children,
			container,
			type = 'default',
			sideOffset = 4,
			...props
		},
		ref,
	) => (
		<PopoverPrimitive.Portal container={container}>
			<PopoverPrimitive.Content
				ref={ref}
				sideOffset={sideOffset}
				className={cn(contentClassName, className)}
				{...props}
			>
				{type === 'warning' ? (
					<Alert01Icon className="size-4 text-warning" />
				) : type === 'error' ? (
					<Alert01Icon className="size-4 text-destructive" />
				) : null}
				{children}
			</PopoverPrimitive.Content>
		</PopoverPrimitive.Portal>
	),
)
PopoverContent.displayName = PopoverPrimitive.Content.displayName

const Tooltip = TooltipPrimitive.Root
const TooltipTrigger = TooltipPrimitive.Trigger
const TooltipContent = React.forwardRef<
	React.ElementRef<typeof TooltipPrimitive.Content>,
	React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content> & {
		type?: 'default' | 'warning' | 'error'
	}
>(({className, children, type = 'default', sideOffset = 4, ...props}, ref) => (
	<TooltipPrimitive.Portal>
		<TooltipPrimitive.Content
			ref={ref}
			{...props}
			sideOffset={sideOffset}
			className={cn(contentClassName, className)}
		>
			{type === 'warning' ? (
				<Alert01Icon className="size-4 text-warning" />
			) : type === 'error' ? (
				<Alert01Icon className="size-4 text-destructive" />
			) : null}
			{children}
		</TooltipPrimitive.Content>
	</TooltipPrimitive.Portal>
))
TooltipContent.displayName = TooltipPrimitive.Content.displayName

function HybridTooltip(props: TooltipProps & PopoverProps) {
	const isTouch = useTouch()

	return isTouch ? <Popover {...props} /> : <Tooltip {...props} />
}

function HybridTooltipTrigger(
	props: TooltipTriggerProps & PopoverTriggerProps,
) {
	const isTouch = useTouch()

	return isTouch ? <PopoverTrigger {...props} /> : <TooltipTrigger {...props} />
}

const HybridTooltipContent = React.forwardRef<
	React.ElementRef<typeof TooltipContent | typeof PopoverContent>,
	React.ComponentPropsWithoutRef<TooltipContentProps & PopoverContentProps> & {
		type?: 'default' | 'warning' | 'error'
	}
>((props, ref) => {
	const isTouch = useTouch()

	return isTouch ? (
		<PopoverContent ref={ref} {...props} />
	) : (
		<TooltipContent ref={ref} {...props} />
	)
})

HybridTooltipContent.displayName = 'HybridTooltipContent'

export {HybridTooltip, HybridTooltipContent, HybridTooltipTrigger}
