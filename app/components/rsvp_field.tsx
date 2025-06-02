import TickMarkIcon from "@/components/icons/tick-mark-icon";
import XMarkIcon from '@/components/icons/x-mark-icon'
import {Button} from '@/components/ui/button'
import {Label} from '@/components/ui/label'
import {cn} from '@/utils/misc/misc'
import {UserQuestion02Icon} from '@hugeicons/react'
import {Rsvp} from '@prisma/client'
import {type LabelHTMLAttributes, useState} from 'react'
import {ErrorList} from './forms'

export default function RsvpField({
	inputProps,
	value: externalValue,
	onValueChange: externalSetValue,
	label,
	required = true,
	labelProps,
	buttonStyle,
	errors,
}: {
	value?: Rsvp
	onValueChange?: (value: Rsvp) => void
	label?: string
	labelProps?: LabelHTMLAttributes<HTMLLabelElement>
	errors?: string[]
	required?: boolean
	buttonStyle?: React.CSSProperties
	inputProps?: React.InputHTMLAttributes<HTMLInputElement>
}) {
	const [localValue, setLocalValue] = useState<Rsvp | undefined>(
		inputProps?.defaultValue as Rsvp | undefined,
	)
	const value = externalValue ?? localValue
	const setValue = externalSetValue ?? setLocalValue

	return (
		<div className="w-full mb-4">
			<div>
				{label ? (
					<Label htmlFor={inputProps?.id} {...labelProps} required={required}>
						{label}
					</Label>
				) : null}
			</div>
			<input {...inputProps} type="hidden" defaultValue={value ?? localValue} />
			<div className="flex flex-wrap items-center gap-x-3 w-full">
				<Button
					type="button"
					onClick={() => setValue(Rsvp.YES)}
					variant={value === Rsvp.YES ? 'primary' : 'default'}
					className={cn(
						'flex flex-1 items-center group !cursor-pointer',
						value === Rsvp.YES ? 'shadow-md' : 'opacity-50 hover:opacity-100',
					)}
					style={buttonStyle}
				>
					Going <TickMarkIcon className="size-4" />
				</Button>
				<Button
					type="button"
					onClick={() => setValue(Rsvp.MAYBE)}
					variant={value === Rsvp.MAYBE ? 'primary' : 'default'}
					className={cn(
						'flex flex-1 items-center group !cursor-pointer',
						value === Rsvp.MAYBE ? 'shadow-md' : 'opacity-50 hover:opacity-100',
					)}
					style={buttonStyle}
				>
					Maybe <UserQuestion02Icon className="size-4" />
				</Button>
				<Button
					type="button"
					onClick={() => setValue(Rsvp.NO)}
					variant={value === Rsvp.NO ? 'destructive' : 'default'}
					className={cn(
						'flex flex-1 items-center group !cursor-pointer',
						value === Rsvp.NO ? 'shadow-md' : 'opacity-50 hover:opacity-100',
					)}
					style={buttonStyle}
				>
					Not going <XMarkIcon className="size-4" />
				</Button>
			</div>
			<ErrorList errors={errors} />
		</div>
	)
}
