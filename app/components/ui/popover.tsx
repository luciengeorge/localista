import * as PopoverPrimitive from '@radix-ui/react-popover'
import {cva, type VariantProps} from 'class-variance-authority'
import clsx from 'clsx'
import * as React from 'react'

const Popover = PopoverPrimitive.Root

const PopoverTrigger = PopoverPrimitive.Trigger

const PopoverAnchor = PopoverPrimitive.Anchor

export const popoverVariants = cva(
	'z-50 rounded-md border shadow-md outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
	{
		variants: {
			as: {
				dropdown: 'w-72 bg-popover p-4 text-popover-foreground',
				popover: 'w-auto bg-white text-secondary-950 text-center text-sm p-2',
			},
		},
		defaultVariants: {
			as: 'dropdown',
		},
	},
)

const PopoverContent = React.forwardRef<
	React.ElementRef<typeof PopoverPrimitive.Content>,
	React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content> &
		VariantProps<typeof popoverVariants>
>(
	(
		{className, align = 'center', sideOffset = 4, as = 'dropdown', ...props},
		ref,
	) => (
		<PopoverPrimitive.Portal>
			<PopoverPrimitive.Content
				ref={ref}
				align={align}
				sideOffset={sideOffset}
				className={clsx(popoverVariants({as}), className)}
				{...props}
			/>
		</PopoverPrimitive.Portal>
	),
)
PopoverContent.displayName = PopoverPrimitive.Content.displayName

export {Popover, PopoverAnchor, PopoverContent, PopoverTrigger}
