import {
	getInputProps,
	useInputControl,
	type FormMetadata,
} from '@conform-to/react'
import {Usage} from '@prisma/client'
import {type z} from 'zod'
import {TeamSizeSchema, type OnboardingFormSchema} from '~/utils/auth_schemas'
import {ErrorList, Field} from './forms'
import {Label} from './label'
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

	return (
		<CarouselItem>
			<div className="px-1">
				<Field
					inputProps={{
						...getInputProps(fields.firstName, {type: 'text'}),
						placeholder: 'Enter your firstname',
						autoComplete: 'given-name',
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
							className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-white/50 group-has-[:checked]:text-white group-has-[:checked]:bg-primary !ml-0 cursor-pointer"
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
							className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-white/50 group-has-[:checked]:text-white group-has-[:checked]:bg-primary cursor-pointer"
						>
							personal use
						</Label>
					</div>
				</RadioGroup>
				<div className="min-h-[32px] px-4 pb-3 pt-1">
					<ErrorList id={fields.usage.errorId} errors={fields.usage.errors} />
				</div>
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
							className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-white/50 group-has-[:checked]:text-white group-has-[:checked]:bg-primary !ml-0 cursor-pointer"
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
							className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-white/50 group-has-[:checked]:text-white group-has-[:checked]:bg-primary cursor-pointer"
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
							className="capitalize inline-flex items-center justify-center px-4 py-2 h-9 border border-primary whitespace-nowrap rounded-md text-sm font-medium transition-colors text-primary bg-white/50 group-has-[:checked]:text-white group-has-[:checked]:bg-primary cursor-pointer"
						>
							{TeamSizeSchema.Values['More than 10']}
						</Label>
					</div>
				</RadioGroup>
				<div className="min-h-[32px] px-4 pb-3 pt-1">
					<ErrorList
						id={fields.teamSize.errorId}
						errors={fields.teamSize.errors}
					/>
				</div>
			</div>
		</CarouselItem>
	)
}
