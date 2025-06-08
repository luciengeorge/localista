import {Label} from '@/components/ui/label'
import {
	NumberOfEventsSchema,
	TeamSizeSchema,
	type OnboardingFormSchema,
} from '@/utils/auth/auth-schemas.ts'
import {
	getInputProps,
	useInputControl,
	type FormMetadata,
} from '@conform-to/react'
import {Usage} from '@prisma/client'
import {type z} from 'zod'
import {ErrorList, Field} from './forms'
import {InputErrorWrapper} from './input_error_wrapper'
import {CarouselItem} from './ui/carousel'
import {RadioGroup, RadioGroupItem} from './ui/radio-group'

export function OnboardingStep1({
	fields,
	firstName,
}: {
	fields: ReturnType<
		FormMetadata<z.infer<typeof OnboardingFormSchema>, string[]>['getFieldset']
	>
	firstName: ReturnType<typeof useInputControl<string>>
}) {
	const usage = useInputControl(fields.usage)
	const teamSize = useInputControl(fields.teamSize)
	const numberOfEvents = useInputControl(fields.numberOfEvents)

	return (
		<CarouselItem>
			<div className="px-1">
				<Field
					inputProps={{
						...getInputProps(fields.firstName, {type: 'text'}),
						placeholder: 'Enter your firstname',
						autoComplete: 'given-name',
						autoFocus: true,
						onChange: e => firstName.change(e.target.value),
					}}
					labelProps={{
						htmlFor: fields.firstName.id,
						children: 'Firstname',
					}}
					errors={fields.firstName.errors}
				/>
				<Field
					inputProps={{
						...getInputProps(fields.lastName, {type: 'text'}),
						placeholder: 'Enter your lastname',
						autoComplete: 'family-name',
					}}
					labelProps={{
						htmlFor: fields.lastName.id,
						children: 'Lastname',
					}}
					errors={fields.lastName.errors}
				/>
				<Label htmlFor={fields.usage.id}>
					How are you planning on using Localista?
				</Label>
				<RadioGroup
					defaultValue={usage.value}
					onValueChange={usage.change}
					className="mt-2 flex"
				>
					<div className="group flex items-center space-x-2">
						<RadioGroupItem
							value={Usage.TEAM}
							id={Usage.TEAM}
							className="hidden"
						/>
						<Label
							htmlFor={Usage.TEAM}
							className="!ml-0 inline-flex h-9 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-primary bg-accent px-4 py-2 text-sm font-medium capitalize text-primary transition-colors group-has-[:checked]:bg-primary group-has-[:checked]:text-white"
						>
							with my team
						</Label>
					</div>
					<div className="group flex items-center space-x-2">
						<RadioGroupItem
							value={Usage.PERSONAL}
							id={Usage.PERSONAL}
							className="hidden"
						/>
						<Label
							htmlFor={Usage.PERSONAL}
							className="inline-flex h-9 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-primary bg-accent px-4 py-2 text-sm font-medium capitalize text-primary transition-colors group-has-[:checked]:bg-primary group-has-[:checked]:text-white"
						>
							personal use
						</Label>
					</div>
				</RadioGroup>
				<InputErrorWrapper>
					<ErrorList id={fields.usage.errorId} errors={fields.usage.errors} />
				</InputErrorWrapper>
				<Label htmlFor={fields.teamSize.id}>How big is your team?</Label>
				<RadioGroup
					defaultValue={teamSize.value}
					onValueChange={teamSize.change}
					className="mt-2 flex"
				>
					<div className="group flex items-center space-x-2">
						<RadioGroupItem
							value={TeamSizeSchema.Values['1-3']}
							id={TeamSizeSchema.Values['1-3']}
							className="hidden"
						/>
						<Label
							htmlFor={TeamSizeSchema.Values['1-3']}
							className="!ml-0 inline-flex h-9 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-primary bg-accent px-4 py-2 text-sm font-medium capitalize text-primary transition-colors group-has-[:checked]:bg-primary group-has-[:checked]:text-white"
						>
							{TeamSizeSchema.Values['1-3']}
						</Label>
					</div>
					<div className="group flex items-center space-x-2">
						<RadioGroupItem
							value={TeamSizeSchema.Values['4-10']}
							id={TeamSizeSchema.Values['4-10']}
							className="hidden"
						/>
						<Label
							htmlFor={TeamSizeSchema.Values['4-10']}
							className="inline-flex h-9 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-primary bg-accent px-4 py-2 text-sm font-medium capitalize text-primary transition-colors group-has-[:checked]:bg-primary group-has-[:checked]:text-white"
						>
							{TeamSizeSchema.Values['4-10']}
						</Label>
					</div>
					<div className="group flex items-center space-x-2">
						<RadioGroupItem
							value={TeamSizeSchema.Values['More than 10']}
							id={TeamSizeSchema.Values['More than 10']}
							className="hidden"
						/>
						<Label
							htmlFor={TeamSizeSchema.Values['More than 10']}
							className="inline-flex h-9 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-primary bg-accent px-4 py-2 text-sm font-medium capitalize text-primary transition-colors group-has-[:checked]:bg-primary group-has-[:checked]:text-white"
						>
							{TeamSizeSchema.Values['More than 10']}
						</Label>
					</div>
				</RadioGroup>
				<InputErrorWrapper>
					<ErrorList
						id={fields.teamSize.errorId}
						errors={fields.teamSize.errors}
					/>
				</InputErrorWrapper>
				<Label htmlFor={fields.numberOfEvents.id}>
					How many events do you host every year?
				</Label>
				<RadioGroup
					defaultValue={numberOfEvents.value}
					onValueChange={numberOfEvents.change}
					className="mt-2 flex"
				>
					<div className="group flex items-center space-x-2">
						<RadioGroupItem
							value={NumberOfEventsSchema.Values['1-5']}
							id={NumberOfEventsSchema.Values['1-5']}
							className="hidden"
						/>
						<Label
							htmlFor={NumberOfEventsSchema.Values['1-5']}
							className="!ml-0 inline-flex h-9 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-primary bg-accent px-4 py-2 text-sm font-medium capitalize text-primary transition-colors group-has-[:checked]:bg-primary group-has-[:checked]:text-white"
						>
							{NumberOfEventsSchema.Values['1-5']}
						</Label>
					</div>
					<div className="group flex items-center space-x-2">
						<RadioGroupItem
							value={NumberOfEventsSchema.Values['6-10']}
							id={NumberOfEventsSchema.Values['6-10']}
							className="hidden"
						/>
						<Label
							htmlFor={NumberOfEventsSchema.Values['6-10']}
							className="inline-flex h-9 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-primary bg-accent px-4 py-2 text-sm font-medium capitalize text-primary transition-colors group-has-[:checked]:bg-primary group-has-[:checked]:text-white"
						>
							{NumberOfEventsSchema.Values['6-10']}
						</Label>
					</div>
					<div className="group flex items-center space-x-2">
						<RadioGroupItem
							value={NumberOfEventsSchema.Values['11-20']}
							id={NumberOfEventsSchema.Values['11-20']}
							className="hidden"
						/>
						<Label
							htmlFor={NumberOfEventsSchema.Values['11-20']}
							className="inline-flex h-9 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-primary bg-accent px-4 py-2 text-sm font-medium capitalize text-primary transition-colors group-has-[:checked]:bg-primary group-has-[:checked]:text-white"
						>
							{NumberOfEventsSchema.Values['11-20']}
						</Label>
					</div>
					<div className="group flex items-center space-x-2">
						<RadioGroupItem
							value={NumberOfEventsSchema.Values['More than 20']}
							id={NumberOfEventsSchema.Values['More than 20']}
							className="hidden"
						/>
						<Label
							htmlFor={NumberOfEventsSchema.Values['More than 20']}
							className="inline-flex h-9 cursor-pointer items-center justify-center whitespace-nowrap rounded-md border border-primary bg-accent px-4 py-2 text-sm font-medium capitalize text-primary transition-colors group-has-[:checked]:bg-primary group-has-[:checked]:text-white"
						>
							{NumberOfEventsSchema.Values['More than 20']}
						</Label>
					</div>
				</RadioGroup>
				<InputErrorWrapper>
					<ErrorList
						id={fields.teamSize.errorId}
						errors={fields.teamSize.errors}
					/>
				</InputErrorWrapper>
			</div>
		</CarouselItem>
	)
}
