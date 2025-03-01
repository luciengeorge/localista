import {Slot} from '@radix-ui/react-slot'
import {cva, type VariantProps} from 'class-variance-authority'
import * as React from 'react'

import {cn} from '~/utils/misc.tsx'
import {Tooltip, TooltipContent, TooltipTrigger} from './tooltip'

const buttonVariants = cva(
	'inline-flex gap-3 items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
	{
		variants: {
			variant: {
				primary:
					'bg-primary text-white shadow hover:bg-primary/90 hover:text-white',
				success:
					'bg-emerald-600 text-white hover:text-white shadow hover:bg-emerald-600/90 focus-visible:ring-emerald-600',
				default:
					'bg-white text-secondary-900 ring-gray-300 hover:bg-gray-50 hover:text-foreground border border-gray-300',
				destructive:
					'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90 hover:text-destructive-foreground',
				'destructive-outline':
					'border border-destructive text-destructive shadow-sm hover:bg-destructive hover:text-destructive-foreground',
				warning:
					'bg-warning text-white border border-warning shadow-sm hover:bg-warning/90 hover:text-white',
				outline:
					'border border-input bg-background text-primary shadow-sm hover:text-primary/90 hover:border-primary/90',
				'outline-muted':
					'border border-gray-500 bg-transparent text-secondary hover:text-foreground shadow-sm hover:bg-accent',
				secondary:
					'bg-secondary-400 text-white shadow-sm hover:bg-secondary-900 hover:text-white',
				ghost: 'hover:bg-accent hover:text-primary',
				'ghost-destructive': 'hover:bg-accent hover:text-destructive',
				link: 'text-secondary-700 hover:text-primary',
				'link-destructive': 'text-destructive hover:text-destructive/90',
				unset: '',
			},
			size: {
				default: 'h-9 px-4 py-2',
				xs: 'h-6 px-2.5 text-xs',
				sm: 'h-8 px-3 text-xs',
				lg: 'h-10 px-8 text-base',
				xl: 'h-12 px-10 text-xl',
				'icon-sm': 'h-6 w-6',
				icon: 'h-9 w-9',
				'icon-lg': 'h-12 w-12',
				'icon-xl': 'h-14 w-14',
				unset: '',
			},
			shape: {
				rounded: 'rounded-md',
				pill: 'rounded-full',
				sharp: 'rounded-none',
				unset: '',
			},
		},
		defaultVariants: {
			variant: 'primary',
			size: 'default',
			shape: 'rounded',
		},
	},
)

export interface ButtonProps
	extends React.ButtonHTMLAttributes<HTMLButtonElement>,
		VariantProps<typeof buttonVariants> {
	asChild?: boolean
	tooltipText?: string
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
	(
		{className, variant, size, shape, tooltipText, asChild = false, ...props},
		ref,
	) => {
		const Comp = asChild ? Slot : 'button'
		return tooltipText ? (
			<Tooltip>
				<TooltipTrigger asChild>
					<Comp
						className={cn(buttonVariants({variant, size, shape, className}))}
						ref={ref}
						{...props}
					/>
				</TooltipTrigger>
				<TooltipContent>{tooltipText}</TooltipContent>
			</Tooltip>
		) : (
			<Comp
				className={cn(buttonVariants({variant, size, shape, className}))}
				ref={ref}
				{...props}
			/>
		)
	},
)
Button.displayName = 'Button'

export {Button, buttonVariants}
