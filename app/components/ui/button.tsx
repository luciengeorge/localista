import {cn} from '@/utils/misc/misc'
import {Slot} from '@radix-ui/react-slot'
import {cva, type VariantProps} from 'class-variance-authority'
import {LoaderCircle} from 'lucide-react'
import {AnimatePresence, motion} from 'motion/react'
import * as React from 'react'

const buttonVariants = cva(
	"inline-grid place-items-center [grid-template-areas:'stack'] whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
	{
		variants: {
			variant: {
				primary:
					'bg-primary text-white shadow hover:bg-primary/90 hover:text-white',
				success:
					'bg-success-600 text-white hover:text-white shadow hover:bg-success-600/90 focus-visible:ring-success-600',
				default:
					'bg-white text-secondary-900 ring-gray-300 hover:bg-gray-50 hover:text-foreground border border-gray-300',
				'default-rounded':
					' bg-white text-secondary-900 ring-gray-300 hover:bg-gray-50 hover:text-foreground border border-gray-300 !rounded-xl',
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
				ghost: 'hover:bg-accent hover:text-accent-foreground',
				'ghost-destructive': 'hover:bg-accent hover:text-destructive',
				link: 'text-accent-foreground hover:text-primary',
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
				'icon-2xl': '!w-[4.25rem] !h-[4.25rem]',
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
	loading?: boolean
	spanClassName?: string
}

export type ButtonStyleProps = Pick<ButtonProps, 'variant' | 'size' | 'shape'>

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
	(
		{
			className,
			spanClassName,
			loading,
			variant,
			size,
			shape,
			asChild = false,
			...props
		},
		ref,
	) => {
		const Comp = asChild ? Slot : 'button'
		const {children, ...rest} = props
		return (
			<Comp
				className={cn(
					buttonVariants({variant, size, shape, className}),
					className,
				)}
				ref={ref}
				{...rest}
			>
				<span
					className={cn(
						spanClassName,
						loading && 'invisible',
						'c-text-inherit flex items-center gap-3 [grid-area:stack]',
					)}
				>
					{children}
				</span>
				<AnimatePresence>
					{loading ? (
						<motion.div
							initial={{scale: 0}}
							animate={{scale: 1}}
							exit={{scale: 0}}
							className="flex items-center justify-center [grid-area:stack]"
						>
							<LoaderCircle
								aria-label="Loading"
								className={cn(
									'mx-auto my-auto size-5 animate-spin',
									loading ? 'visible' : 'invisible',
								)}
							/>
						</motion.div>
					) : null}
				</AnimatePresence>
			</Comp>
		)
	},
)
Button.displayName = 'Button'

export {Button, buttonVariants}
