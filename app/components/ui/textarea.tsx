import * as React from 'react'

import {cn} from '@/utils/misc/misc'

export interface TextareaProps
	extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const TextArea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
	({className, ...props}, ref) => {
		return (
			<textarea
				className={cn(
					'!block w-full h-full min-h-[60px] rounded-md border border-border bg-accent px-3 py-2 text-sm placeholder:text-muted-foreground shadow-sm focus:!border-input focus:outline-none focus:!ring-1 focus:!ring-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 data-[locked=true]:!border-transparent data-[locked=true]:!resize-none data-[locked=true]:!shadow-none data-[locked=true]:!outline-none data-[locked=true]:!ring-0',
					className,
				)}
				ref={ref}
				{...props}
			/>
		)
	},
)
TextArea.displayName = 'TextArea'

export {TextArea}
