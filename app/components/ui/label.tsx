import * as LabelPrimitive from '@radix-ui/react-label'
import {cva, type VariantProps} from 'class-variance-authority'
import * as React from 'react'
import {cn} from '~/utils/misc/misc'

const labelVariants = cva(
	'text-sm font-heading !uppercase font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
)

const Label = React.forwardRef<
	React.ElementRef<typeof LabelPrimitive.Root>,
	React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> &
		VariantProps<typeof labelVariants> & {
			required?: boolean
		}
>(({className, required, ...props}, ref) => (
	<>
		{required && !props.hidden ? (
			<div className="inline text-left">
				<LabelPrimitive.Root
					ref={ref}
					className={cn(labelVariants(), className)}
					{...props}
				/>
				<abbr
					title="required"
					className="no-underline ml-1 text-primary text-lg"
				>
					*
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
