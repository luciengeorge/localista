import {Slot} from '@radix-ui/react-slot'
import {cva, type VariantProps} from 'class-variance-authority'
import clsx from 'clsx'
import * as React from 'react'

const buttonVariants = cva(
	'inline-flex items-center justify-center text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-within:ring-2 !ring-primary-600 ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border-2',
	{
		variants: {
			variant: {
				primary:
					'bg-primary !text-white hover:bg-primary-600 border-primary hover:border-primary-600',
				default:
					'bg-white !text-gray-900 !ring-gray-300 hover:bg-gray-50 border border-gray-300',
				destructive:
					'bg-destructive !text-destructive-foreground hover:bg-destructive-600 border-destructive hover:border-destructive-600',
				outline:
					'!bg-transparent text-primary-500 !ring-primary-500 border-2 border-primary-500 hover:text-primary-600 hover:border-primary-600',
				secondary:
					'bg-secondary-100 !text-secondary-foreground hover:bg-secondary-200 border-secondary-100 hover:border-secondary-200',
				ghost: 'hover:bg-accent hover:text-accent-foreground',
				link: 'text-secondary-700 underline-offset-4 !border-0 hover:text-primary-600',
			},
			size: {
				default: 'h-10 px-4 py-2',
				wide: 'px-24 py-5',
				sm: 'h-9 px-3',
				lg: 'h-11 px-8',
				xl: 'h-14 px-12 !text-xl',
				pill: 'px-12 py-3 leading-3',
				icon: 'h-10 w-10',
				none: 'h-auto w-auto p-0',
			},
			shape: {
				rounded: 'rounded-md',
				pill: 'rounded-full',
				sharp: 'rounded-none',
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
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
	({className, variant, size, shape, asChild = false, ...props}, ref) => {
		const Comp = asChild ? Slot : 'button'
		return (
			<Comp
				className={clsx(buttonVariants({variant, size, shape, className}))}
				ref={ref}
				{...props}
			/>
		)
	},
)
Button.displayName = 'Button'

export {Button, buttonVariants}
