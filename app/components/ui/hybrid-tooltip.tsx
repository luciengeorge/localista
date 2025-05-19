import {useTouch} from '@/providers/touch-provider'
import {cn} from '@/utils/misc/misc'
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
import * as React from 'react'
import {
	Tooltip,
	TooltipContent,
	TooltipContentClassName,
	TooltipContentDefaultSideOffset,
	TooltipTrigger,
} from './tooltip'

const Popover = PopoverPrimitive.Root
const PopoverTrigger = PopoverPrimitive.Trigger
const PopoverContent = React.forwardRef<
	React.ElementRef<typeof PopoverPrimitive.Content>,
	React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content> & {
		container?: HTMLElement | null
	}
>(
	(
		{
			className,
			container,
			sideOffset = TooltipContentDefaultSideOffset,
			...props
		},
		ref,
	) => (
		<PopoverPrimitive.Portal container={container}>
			<PopoverPrimitive.Content
				ref={ref}
				side={props.side ?? 'top'}
				sideOffset={sideOffset}
				className={cn(TooltipContentClassName, className)}
				{...props}
			/>
		</PopoverPrimitive.Portal>
	),
)
PopoverContent.displayName = PopoverPrimitive.Content.displayName

function HybridTooltip(props: TooltipProps & PopoverProps) {
	const isTouch = useTouch()

	return isTouch ? <Popover {...props} /> : <Tooltip {...props} />
}

function HybridTooltipTrigger(
	props: TooltipTriggerProps & PopoverTriggerProps,
) {
	const isTouch = useTouch()

	return isTouch ? (
		<PopoverTrigger {...props} type="button" />
	) : (
		<TooltipTrigger {...props} type="button" />
	)
}

const HybridTooltipContent = React.forwardRef<
	React.ElementRef<typeof TooltipContent | typeof PopoverContent>,
	(TooltipContentProps | PopoverContentProps) & {
		type?: 'default' | 'warning' | 'error'
	}
>((props, ref) => {
	const isTouch = useTouch()

	return isTouch ? (
		<PopoverContent ref={ref} {...(props as PopoverContentProps)} />
	) : (
		<TooltipContent ref={ref} {...(props as TooltipContentProps)} />
	)
})
HybridTooltipContent.displayName = 'HybridTooltipContent'

export {HybridTooltip, HybridTooltipContent, HybridTooltipTrigger}
