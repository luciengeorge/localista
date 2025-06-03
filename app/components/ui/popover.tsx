import {cn} from '@/utils/misc/misc'
import * as PopoverPrimitive from '@radix-ui/react-popover'
import * as React from 'react'
import {ScrollArea} from './scroll-area'

const PopoverClassName = `z-50 max-w-80 rounded-md border bg-accent text-sm shadow-md outline-none shadow-lg
data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0
data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2
data-[side=right]:slide-in-from-left-2
data-[side=top]:slide-in-from-bottom-2 max-h-[min(350px,var(--radix-popper-available-height))]`

const Popover = PopoverPrimitive.Root

const PopoverTrigger = PopoverPrimitive.Trigger

const PopoverAnchor = PopoverPrimitive.Anchor

const PopoverContent = React.forwardRef<
	React.ElementRef<typeof PopoverPrimitive.Content>,
	React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content> & {
		container?: HTMLElement | null
		dialogCompat?: boolean
	}
>(
	(
		{
			className,
			container,
			dialogCompat = false,
			align = 'center',
			sideOffset = 4,
			children,
			...props
		},
		ref,
	) => {
		function renderPopoverContent() {
			return (
				<PopoverPrimitive.Content
					ref={ref}
					align={align}
					sideOffset={sideOffset}
					className={cn(PopoverClassName, className)}
					{...props}
				>
					<ScrollArea viewPortClassName="max-h-[min(350px,var(--radix-popper-available-height))]">
						{children}
					</ScrollArea>
				</PopoverPrimitive.Content>
			)
		}

		return dialogCompat ? (
			renderPopoverContent()
		) : (
			<PopoverPrimitive.Portal container={container}>
				{renderPopoverContent()}
			</PopoverPrimitive.Portal>
		)
	},
)
PopoverContent.displayName = PopoverPrimitive.Content.displayName

export {Popover, PopoverAnchor, PopoverContent, PopoverTrigger}
