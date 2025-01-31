import {Cancel01Icon, Tick02Icon, UserQuestion02Icon} from '@hugeicons/react'
import {Rsvp} from '@prisma/client'
import {type LabelHTMLAttributes, useState} from 'react'
import {buttonVariants} from '~/components/ui/button'
import {Label} from '~/components/ui/label'
import {RadioGroup, RadioGroupItem} from '~/components/ui/radio-group'
import {cn} from '~/utils/misc'
import {ErrorList} from './forms'

export default function RsvpField({
	inputProps,
	value: externalValue,
	onValueChange: externalSetValue,
	noHidden,
	label,
	required = true,
	labelProps,
	className,
	errors,
}: {
	value?: Rsvp
	onValueChange?: (value: Rsvp) => void
	noHidden?: boolean
	label?: string
	labelProps?: LabelHTMLAttributes<HTMLLabelElement>
	errors?: string[]
	required?: boolean
	className?: string
	inputProps?: React.InputHTMLAttributes<HTMLInputElement>
}) {
	const [localValue, setLocalValue] = useState<Rsvp | undefined>(undefined)
	const value = externalValue ?? localValue
	const setValue = externalSetValue ?? setLocalValue

	return (
		<div className="w-full mb-4">
			<div>
				{label ? (
					<Label htmlFor={inputProps?.id} {...labelProps}>
						{label}
					</Label>
				) : null}
				{required ? (
					<abbr
						title="required"
						className="no-underline ml-1 text-primary text-lg"
					>
						*
					</abbr>
				) : null}
			</div>
			<input {...inputProps} type="hidden" value={value ?? localValue} />
			<RadioGroup
				defaultValue={`${inputProps?.defaultValue}`}
				value={value}
				onValueChange={newValue => setValue(newValue as Rsvp)}
				className={cn(className, 'flex w-full mt-2')}
			>
				<div className="flex items-center gap-x-3 w-full">
					<div
						className="flex flex-1 items-center group
          !cursor-pointer"
					>
						<RadioGroupItem value={Rsvp.YES} id={Rsvp.YES} className="hidden" />
						<Label
							htmlFor={Rsvp.YES}
							className={cn(
								buttonVariants(),
								'uppercase bg-transparent text-emerald-600 hover:text-white hover:bg-emerald-600 border border-emerald-600 outline-emerald-600 w-full group-has-[:checked]:text-white group-has-[:checked]:bg-emerald-600',
							)}
						>
							Going <Tick02Icon className="size-4" />
						</Label>
					</div>
					<div
						className="flex flex-1 items-center group
          !cursor-pointer"
					>
						<RadioGroupItem
							value={Rsvp.MAYBE}
							id={Rsvp.MAYBE}
							className="hidden"
						/>
						<Label
							htmlFor={Rsvp.MAYBE}
							className={cn(
								buttonVariants({variant: 'default'}),
								'grow group-has-[:checked]:!border-gray-900 group-has-[:checked]:bg-gray-200',
							)}
						>
							Maybe <UserQuestion02Icon className="size-4" />
						</Label>
					</div>
					{!noHidden ? (
						<div
							className="flex flex-1 items-center group
            !cursor-pointer"
						>
							<RadioGroupItem value={Rsvp.NO} id={Rsvp.NO} className="hidden" />
							<Label
								htmlFor={Rsvp.NO}
								className={cn(
									buttonVariants(),
									'uppercase bg-transparent text-destructive hover:bg-destructive hover:text-white border border-destructive w-full group-has-[:checked]:text-white group-has-[:checked]:bg-destructive',
								)}
							>
								Not going <Cancel01Icon className="size-4" />
							</Label>
						</div>
					) : (
						''
					)}
				</div>
			</RadioGroup>
			<ErrorList errors={errors} />
		</div>
	)
}
