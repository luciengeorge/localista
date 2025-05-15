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
import {type z} from 'zod'
import {Usage} from '~/prisma/client'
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
					className="flex mt-2"
				>
					<div className="flex items-center space-x-2 group">
						<RadioGroupItem
							value={Usage.TEAM}
							id={Usage.TEAM}
							className="hidden"
						/>
						<Label
							htmlFor={Usage.TEAM}
							className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-accent group-has-[:checked]:text-white group-has-[:checked]:bg-primary !ml-0 cursor-pointer"
						>
							with my team
						</Label>
					</div>
					<div className="flex items-center space-x-2 group">
						<RadioGroupItem
							value={Usage.PERSONAL}
							id={Usage.PERSONAL}
							className="hidden"
						/>
						<Label
							htmlFor={Usage.PERSONAL}
							className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-accent group-has-[:checked]:text-white group-has-[:checked]:bg-primary cursor-pointer"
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
					className="flex mt-2"
				>
					<div className="flex items-center space-x-2 group">
						<RadioGroupItem
							value={TeamSizeSchema.Values['1-3']}
							id={TeamSizeSchema.Values['1-3']}
							className="hidden"
						/>
						<Label
							htmlFor={TeamSizeSchema.Values['1-3']}
							className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-accent group-has-[:checked]:text-white group-has-[:checked]:bg-primary !ml-0 cursor-pointer"
						>
							{TeamSizeSchema.Values['1-3']}
						</Label>
					</div>
					<div className="flex items-center space-x-2 group">
						<RadioGroupItem
							value={TeamSizeSchema.Values['4-10']}
							id={TeamSizeSchema.Values['4-10']}
							className="hidden"
						/>
						<Label
							htmlFor={TeamSizeSchema.Values['4-10']}
							className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-accent group-has-[:checked]:text-white group-has-[:checked]:bg-primary cursor-pointer"
						>
							{TeamSizeSchema.Values['4-10']}
						</Label>
					</div>
					<div className="flex items-center space-x-2 group">
						<RadioGroupItem
							value={TeamSizeSchema.Values['More than 10']}
							id={TeamSizeSchema.Values['More than 10']}
							className="hidden"
						/>
						<Label
							htmlFor={TeamSizeSchema.Values['More than 10']}
							className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-accent group-has-[:checked]:text-white group-has-[:checked]:bg-primary cursor-pointer"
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
					className="flex mt-2"
				>
					<div className="flex items-center space-x-2 group">
						<RadioGroupItem
							value={NumberOfEventsSchema.Values['1-5']}
							id={NumberOfEventsSchema.Values['1-5']}
							className="hidden"
						/>
						<Label
							htmlFor={NumberOfEventsSchema.Values['1-5']}
							className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-accent group-has-[:checked]:text-white group-has-[:checked]:bg-primary !ml-0 cursor-pointer"
						>
							{NumberOfEventsSchema.Values['1-5']}
						</Label>
					</div>
					<div className="flex items-center space-x-2 group">
						<RadioGroupItem
							value={NumberOfEventsSchema.Values['6-10']}
							id={NumberOfEventsSchema.Values['6-10']}
							className="hidden"
						/>
						<Label
							htmlFor={NumberOfEventsSchema.Values['6-10']}
							className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-accent group-has-[:checked]:text-white group-has-[:checked]:bg-primary cursor-pointer"
						>
							{NumberOfEventsSchema.Values['6-10']}
						</Label>
					</div>
					<div className="flex items-center space-x-2 group">
						<RadioGroupItem
							value={NumberOfEventsSchema.Values['11-20']}
							id={NumberOfEventsSchema.Values['11-20']}
							className="hidden"
						/>
						<Label
							htmlFor={NumberOfEventsSchema.Values['11-20']}
							className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-accent group-has-[:checked]:text-white group-has-[:checked]:bg-primary cursor-pointer"
						>
							{NumberOfEventsSchema.Values['11-20']}
						</Label>
					</div>
					<div className="flex items-center space-x-2 group">
						<RadioGroupItem
							value={NumberOfEventsSchema.Values['More than 20']}
							id={NumberOfEventsSchema.Values['More than 20']}
							className="hidden"
						/>
						<Label
							htmlFor={NumberOfEventsSchema.Values['More than 20']}
							className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-accent group-has-[:checked]:text-white group-has-[:checked]:bg-primary cursor-pointer"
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
