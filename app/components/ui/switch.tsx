import * as SwitchPrimitives from '@radix-ui/react-switch'
import * as React from 'react'
import {booleanToString} from '~/utils/forms'

import {cn} from '~/utils/misc.tsx'

const Switch = React.forwardRef<
	React.ElementRef<typeof SwitchPrimitives.Root>,
	React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root> & {
		inputProps?: React.InputHTMLAttributes<HTMLInputElement>
	}
>(({className, inputProps, ...props}, ref) => {
	const [localChecked, setLocalChecked] = React.useState('off')

	return (
		<SwitchPrimitives.Root
			className={cn(
				'peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-secondary-200',
				className,
			)}
			{...props}
			ref={ref}
			checked={
				props.checked !== undefined ? props.checked : localChecked === 'on'
			}
			onCheckedChange={
				props.onCheckedChange ||
				(checked => {
					setLocalChecked(booleanToString(checked))
				})
			}
		>
			<input
				name={props.name}
				value={
					props.checked !== undefined
						? booleanToString(props.checked)
						: localChecked
				}
				{...inputProps}
				type="hidden"
			/>
			<SwitchPrimitives.Thumb
				className={cn(
					'pointer-events-none block h-4 w-4 rounded-full bg-background shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0',
				)}
			/>
		</SwitchPrimitives.Root>
	)
})
Switch.displayName = SwitchPrimitives.Root.displayName

export {Switch}
