import {cn} from '@/utils/misc/misc'
import * as LabelPrimitive from '@radix-ui/react-label'
import {cva, type VariantProps} from 'class-variance-authority'
import * as React from 'react'

const labelVariants = cva(
	'text-sm font-heading !uppercase font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-accent-foreground',
)

const Label = React.forwardRef<
	React.ElementRef<typeof LabelPrimitive.Root>,
	React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> &
		VariantProps<typeof labelVariants> & {
			required?: boolean
			optional?: boolean
		}
>(({className, optional, required, ...props}, ref) => (
	<>
		{(required || optional) && !props.hidden ? (
			<div className="inline text-left">
				<LabelPrimitive.Root
					ref={ref}
					className={cn(labelVariants(), className)}
					{...props}
				/>
				<abbr
					title="required"
					className={cn('ml-1 no-underline', {
						'text-lg text-primary': required,
						'text-xs text-muted-foreground': optional,
					})}
				>
					{required ? '*' : optional ? '(optional)' : ''}
				</abbr>
			</div>
		) : (
			<LabelPrimitive.Root
				ref={ref}
				className={cn(labelVariants(), className)}
				{...props}
			/>
		)}
	</>
))
Label.displayName = LabelPrimitive.Root.displayName

export {Label}
