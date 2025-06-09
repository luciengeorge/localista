import TickMarkIcon from '@/components/icons/tick-mark-icon'
import XMarkIcon from '@/components/icons/x-mark-icon'
import {Button} from '@/components/ui/button'
import {cn} from '@/utils/misc/misc'
import {Rsvp} from '@prisma/client'
import {useState} from 'react'
import {ErrorList} from './forms'
import QuestionMarkIcon from './icons/question-mark-icon'

export default function RsvpField({
	inputProps,
	value: externalValue,
	onValueChange: externalSetValue,
	buttonStyle,
	errors,
}: {
	value?: Rsvp
	onValueChange?: (value: Rsvp) => void
	errors?: string[]
	buttonStyle?: React.CSSProperties
	inputProps?: React.InputHTMLAttributes<HTMLInputElement>
}) {
	const [localValue, setLocalValue] = useState<Rsvp | undefined>(
		inputProps?.defaultValue as Rsvp | undefined,
	)
	const value = externalValue ?? localValue
	const setValue = externalSetValue ?? setLocalValue

	return (
		<div className="mb-4 w-full">
			<input {...inputProps} type="hidden" defaultValue={value ?? localValue} />
			<div className="flex w-full flex-wrap items-center gap-x-4">
				<Button
					type="button"
					onClick={() => setValue(Rsvp.YES)}
					variant={value === Rsvp.YES ? 'primary' : 'default'}
					spanClassName="flex flex-col justify-center items-center !gap-y-0"
					className={cn(
						'!size-[75px] rounded-2xl !p-0 transition-all',
						value === Rsvp.YES ? 'shadow-md' : 'opacity-50 hover:opacity-100',
					)}
					style={buttonStyle}
				>
					<TickMarkIcon className="size-8" />
					<span>I'm Going</span>
				</Button>
				<Button
					type="button"
					onClick={() => setValue(Rsvp.MAYBE)}
					variant={value === Rsvp.MAYBE ? 'primary' : 'default'}
					spanClassName="flex flex-col justify-center items-center !gap-y-0"
					className={cn(
						'!size-[75px] rounded-2xl !p-0 transition-all',
						value === Rsvp.MAYBE ? 'shadow-md' : 'opacity-50 hover:opacity-100',
					)}
					style={buttonStyle}
				>
					<QuestionMarkIcon className="size-8" />
					<span>Maybe</span>
				</Button>
				<Button
					type="button"
					onClick={() => setValue(Rsvp.NO)}
					size="icon-2xl"
					variant={value === Rsvp.NO ? 'destructive' : 'default'}
					spanClassName="flex flex-col justify-center items-center !gap-y-0"
					className={cn(
						'!size-[75px] rounded-2xl !p-0 transition-all',
						value === Rsvp.NO ? 'shadow-md' : 'opacity-50 hover:opacity-100',
					)}
					style={buttonStyle}
				>
					<XMarkIcon className="size-8" />
					<span>Not going</span>
				</Button>
			</div>
			<ErrorList errors={errors} />
		</div>
	)
}
