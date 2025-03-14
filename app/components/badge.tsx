import {cva, type VariantProps} from 'class-variance-authority'
import * as React from 'react'
import {cn} from '~/utils/misc/misc'

const badgeVariants = cva(
	'inline-flex items-center gap-x-1.5 rounded-full px-2 py-1 text-xs font-semibold font-heading uppercase',
	{
		variants: {
			variant: {
				default: 'bg-gray-100 text-gray-600 [&>svg]:fill-gray-400',
				primary: 'bg-primary-100 text-primary-700 [&>svg]:fill-primary-500',
				secondary:
					'bg-secondary-100 text-secondary-700 [&>svg]:fill-secondary-500',
				warning: 'bg-yellow-100 text-yellow-800 [&>svg]:fill-yellow-500',
				success: 'bg-green-100 text-green-700 [&>svg]:fill-green-500',
				info: 'bg-blue-100 text-blue-700 [&>svg]:fill-blue-500',
				destructive: 'bg-red-100 text-red-700 [&>svg]:fill-red-500',
			},
		},
		defaultVariants: {
			variant: 'default',
		},
	},
)

export interface BadgeProps
	extends React.HTMLAttributes<HTMLSpanElement>,
		VariantProps<typeof badgeVariants> {}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
	({className, variant, children, ...props}, ref) => {
		return (
			<span
				className={cn(badgeVariants({variant, className}))}
				ref={ref}
				{...props}
			>
				<svg className="h-1.5 w-1.5" viewBox="0 0 6 6" aria-hidden="true">
					<circle cx={3} cy={3} r={3} />
				</svg>
				{children}
			</span>
		)
	},
)

Badge.displayName = 'Badge'
