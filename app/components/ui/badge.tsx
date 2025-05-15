import {cva, type VariantProps} from 'class-variance-authority'
import type * as React from 'react'
import {cn} from '~/utils/misc/misc'

export type BadgeVariant =
	| 'default'
	| 'primary'
	| 'secondary'
	| 'warning'
	| 'success'
	| 'info'
	| 'destructive'

const badgeVariants = cva(
	'inline-flex items-center rounded-md font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 font-heading uppercase',
	{
		variants: {
			variant: {
				default: 'bg-gray-100 text-gray-600 [&>svg]:fill-gray-400',
				primary: 'bg-primary-100 text-primary-700 [&>svg]:fill-primary-500',
				secondary:
					'bg-secondary-100 text-accent-foreground [&>svg]:fill-secondary-500',
				warning: 'bg-yellow-100 text-yellow-800 [&>svg]:fill-yellow-500',
				success: 'bg-emerald-100 text-emerald-700 [&>svg]:fill-emerald-500',
				info: 'bg-blue-100 text-blue-700 [&>svg]:fill-blue-500',
				destructive: 'bg-red-100 text-red-700 [&>svg]:fill-red-500',
			},
			size: {
				default: 'text-xs px-2.5 py-0.5',
				sm: 'text-[0.625rem] px-1.5 py-[0.070rem]',
				xs: 'text-[0.5rem] px-1 py-[0.05rem]',
				large: 'text-sm px-3 py-1',
			},
		},
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	},
)

export interface BadgeProps
	extends React.HTMLAttributes<HTMLDivElement>,
		VariantProps<typeof badgeVariants> {}

function Badge({className, variant, size, ...props}: BadgeProps) {
	return (
		<div className={cn(badgeVariants({variant, size}), className)} {...props} />
	)
}

export {Badge, badgeVariants}
