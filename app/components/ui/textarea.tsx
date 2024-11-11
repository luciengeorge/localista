import * as React from 'react'

import {cn} from '~/utils/misc.tsx'

export interface TextareaProps
	extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
	locked?: boolean
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
	({className, locked, ...props}, ref) => {
		return (
			<textarea
				className={cn(
					'flex min-h-[60px] w-full rounded-md border bg-accent px-3 py-2 text-sm placeholder:text-gray-400',
					className,
					locked
						? 'focus-visible:!outline-none !border-transparent !resize-none !shadow-none !ring-0'
						: 'shadow-sm border-input focus:!border-input focus:!outline-none focus:!ring-1 focus:!ring-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
				)}
				ref={ref}
				{...props}
			/>
		)
	},
)
Textarea.displayName = 'Textarea'

export {Textarea}
