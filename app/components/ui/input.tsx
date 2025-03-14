import * as React from 'react'

import {cn} from '~/utils/misc/misc'

export const INPUT_CLASSNAMES =
	'flex h-9 w-full rounded-md border border-border bg-accent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus:!border-input focus:!outline-none focus:!ring-1 focus:!ring-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50'

export interface InputProps
	extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
	({className, type, ...props}, ref) => {
		return (
			<input
				type={type}
				className={cn(INPUT_CLASSNAMES, className)}
				ref={ref}
				{...props}
			/>
		)
	},
)
Input.displayName = 'Input'

export {Input}
