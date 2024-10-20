import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {Alert01Icon} from '@hugeicons/react'
import {useLoaderData} from '@remix-run/react'
import {useEffect} from 'react'
import ColorInput from '~/components/color_input'
import FontSelect from '~/components/font_select'
import FontSizeSelect from '~/components/font_size_select'
import {ErrorList, Form} from '~/components/forms'
import {Alert, AlertDescription, AlertTitle} from '~/components/ui/alert'
import {Button} from '~/components/ui/button'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {Switch} from '~/components/ui/switch'
import {isLowContrast} from '~/utils/colors'
import {EventConfigSchema} from './$id.eventConfig'
import {
	RelativeFontSizeValuesByType,
	type EventConfigWithoutId,
	type loader,
} from './p.$id'

const presetColors = [
	'#000000',
	'#FFFFFF',
	'#3B2F70',
	'#B1D599',
	'#F4AA75',
	'#80CCD3',
	'#CCC6DE',
	'#73AC73',
	'#E8E3DD',
	'#ECECEC',
	'#EAB2C4',
	'#E3602A',
	'#F3D46F',
	'#EC6B58',
	'#DEF4FF',
	'#646464',
]

interface Props {
	open: boolean
	setOpen: (open: boolean) => void
	previewEventConfig: (eventConfig: EventConfigWithoutId) => void
}

export default function EventConfigForm(props: Props) {
	const {open, setOpen, previewEventConfig} = props

	const {id, event, recommendedFonts} = useLoaderData<typeof loader>()
	const eventId = id
	const eventConfig = event.eventConfig
	const defaultEventConfig = {
		textColor: '#000000',
		textFont: 'default',
		textFontSize: 'normal',

		titleColor: '#ea560c',
		titleFont: 'default',
		titleFontSize: 'normal',

		accentColor: '#ea560c',
		accentFont: 'default',
		accentFontSize: 'normal',

		btnColor: '#ea560c',
		bgColor: '#F5EDE5',
		showAttendance: 'on',
	}

	const [form, fields] = useForm({
		id: 'customise-page-form',
		constraint: getZodConstraint(EventConfigSchema),
		defaultValue: {
			textColor: eventConfig?.textColor ?? defaultEventConfig.textColor,
			textFont: eventConfig?.textFont ?? defaultEventConfig.textFont,
			textFontSize:
				eventConfig?.textFontSize ?? defaultEventConfig.textFontSize,

			titleColor: eventConfig?.titleColor ?? defaultEventConfig.titleColor,
			titleFont: eventConfig?.titleFont ?? defaultEventConfig.titleFont,
			titleFontSize:
				eventConfig?.titleFontSize ?? defaultEventConfig.titleFontSize,

			accentColor: eventConfig?.accentColor ?? defaultEventConfig.accentColor,
			accentFont: eventConfig?.accentFont ?? defaultEventConfig.accentFont,
			accentFontSize:
				eventConfig?.accentFontSize ?? defaultEventConfig.accentFontSize,

			btnColor: eventConfig?.btnColor ?? defaultEventConfig.btnColor,
			bgColor: eventConfig?.bgColor ?? defaultEventConfig.bgColor,
			showAttendance: eventConfig?.showAttendance ? 'on' : 'off',
		},
		onValidate({formData}) {
			const parse = parseWithZod(formData, {schema: EventConfigSchema})
			// ? below for validating the validation 😉
			// console.log('zod parse client', parse)
			return parse
		},
	})

	const titleColorControl = useInputControl(fields.titleColor)
	const titleFontControl = useInputControl(fields.titleFont)
	const titleFontSizeControl = useInputControl(fields.titleFontSize)

	const accentColorControl = useInputControl(fields.accentColor)
	const accentFontControl = useInputControl(fields.accentFont)
	const accentFontSizeControl = useInputControl(fields.accentFontSize)

	const textColorControl = useInputControl(fields.textColor)
	const textFontControl = useInputControl(fields.textFont)
	const textFontSizeControl = useInputControl(fields.textFontSize)

	const btnColorControl = useInputControl(fields.btnColor)
	const bgColorControl = useInputControl(fields.bgColor)

	const showAttendanceControl = useInputControl(fields.showAttendance)

	const lowContrastStatusByField = {
		title: isLowContrast(
			titleColorControl.value ?? '#ea560c',
			bgColorControl.value ?? '#F5EDE5',
		),
		accent: isLowContrast(
			accentColorControl.value ?? '#ea560c',
			bgColorControl.value ?? '#F5EDE5',
		),
		text: isLowContrast(
			textColorControl.value ?? '#000000',
			bgColorControl.value ?? '#F5EDE5',
		),
	}

	useEffect(() => {
		const updatedConfig = {
			textColor: textColorControl.value,
			textFont: textFontControl.value,
			textFontSize: textFontSizeControl.value,
			titleColor: titleColorControl.value,
			titleFont: titleFontControl.value,
			titleFontSize: titleFontSizeControl.value,
			accentColor: accentColorControl.value,
			accentFont: accentFontControl.value,
			accentFontSize: accentFontSizeControl.value,
			btnColor: btnColorControl.value,
			bgColor: bgColorControl.value,
			showAttendance: showAttendanceControl.value === 'on',
		} as EventConfigWithoutId

		previewEventConfig(updatedConfig)

		return () => {
			if (eventConfig) previewEventConfig(eventConfig)
		}
	}, [
		showAttendanceControl.value,
		textColorControl.value,
		textFontControl.value,
		textFontSizeControl.value,
		titleColorControl.value,
		titleFontControl.value,
		titleFontSizeControl.value,
		accentColorControl.value,
		accentFontControl.value,
		accentFontSizeControl.value,
		btnColorControl.value,
		bgColorControl.value,
		eventConfig,
		previewEventConfig,
	])

	function reset() {
		textColorControl.change(defaultEventConfig.textColor)
		textFontControl.change(defaultEventConfig.textFont)
		textFontSizeControl.change(defaultEventConfig.textFontSize)

		titleColorControl.change(defaultEventConfig.titleColor)
		titleFontControl.change(defaultEventConfig.titleFont)
		titleFontSizeControl.change(defaultEventConfig.titleFontSize)

		accentColorControl.change(defaultEventConfig.accentColor)
		accentFontControl.change(defaultEventConfig.accentFont)
		accentFontSizeControl.change(defaultEventConfig.accentFontSize)

		btnColorControl.change(defaultEventConfig.btnColor)
		bgColorControl.change(defaultEventConfig.bgColor)

		showAttendanceControl.change(defaultEventConfig.showAttendance)
	}

	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetContent className="sm:max-w-[400px] bg-white" overlay={false}>
				<SheetHeader>
					<SheetTitle>Customise Event Page</SheetTitle>
				</SheetHeader>

				<Form
					method="POST"
					action={`/events/${eventId}/eventConfig`}
					{...getFormProps(form)}
				>
					<div className=" my-4">
						<div className="mb-4">
							<h3>Title</h3>
							<div className="flex flex-col sm:flex-row sm:items-center gap-2">
								<div>
									<ColorInput
										inputProps={getInputProps(fields.titleColor, {
											type: 'text',
										})}
										value={titleColorControl.value ?? ''}
										onValueChange={titleColorControl.change}
										colorSuggestions={presetColors}
									/>
								</div>
								<div className="flex items-center gap-x-2">
									<FontSelect
										fontSelection={titleFontControl.value ?? ''}
										onFontSelectionChange={titleFontControl.change}
										recommendedFonts={recommendedFonts}
									/>

									<FontSizeSelect
										value={titleFontSizeControl.value ?? ''}
										onValueChange={titleFontSizeControl.change}
										valueOptions={RelativeFontSizeValuesByType.title}
									/>
								</div>
							</div>
							<ErrorList
								errors={[
									...(fields.titleColor.errors ?? []),
									...(fields.titleFont.errors ?? []),
									...(fields.textFontSize.errors ?? []),
								]}
							/>
						</div>

						<div className="mb-4">
							<h3>Header</h3>
							<div className="flex flex-col sm:flex-row sm:items-center gap-2">
								<div>
									<ColorInput
										inputProps={getInputProps(fields.accentColor, {
											type: 'text',
										})}
										value={accentColorControl.value ?? ''}
										onValueChange={accentColorControl.change}
										colorSuggestions={presetColors}
									/>
								</div>
								<div className="flex items-center gap-x-2">
									<FontSelect
										fontSelection={accentFontControl.value ?? ''}
										onFontSelectionChange={accentFontControl.change}
										recommendedFonts={recommendedFonts}
									/>

									<FontSizeSelect
										value={accentFontSizeControl.value ?? ''}
										onValueChange={accentFontSizeControl.change}
										valueOptions={RelativeFontSizeValuesByType.accent}
									/>
								</div>
							</div>
							<ErrorList
								errors={[
									...(fields.accentColor.errors ?? []),
									...(fields.accentFont.errors ?? []),
									...(fields.accentFontSize.errors ?? []),
								]}
							/>
						</div>

						<div className="mb-4">
							<h3>Text</h3>
							<div className="flex flex-col sm:flex-row sm:items-center gap-2">
								<div>
									<ColorInput
										inputProps={getInputProps(fields.textColor, {type: 'text'})}
										value={textColorControl.value ?? ''}
										onValueChange={textColorControl.change}
										colorSuggestions={presetColors}
									/>
									<ErrorList errors={fields.textColor.errors} />
								</div>
								<div className="flex items-center gap-x-2">
									<FontSelect
										fontSelection={textFontControl.value ?? ''}
										onFontSelectionChange={textFontControl.change}
										recommendedFonts={recommendedFonts}
									/>

									<FontSizeSelect
										value={textFontSizeControl.value ?? ''}
										onValueChange={textFontSizeControl.change}
										valueOptions={RelativeFontSizeValuesByType.text}
									/>
								</div>
							</div>
							<ErrorList
								errors={[
									...(fields.textColor.errors ?? []),
									...(fields.textFont.errors ?? []),
									...(fields.textFontSize.errors ?? []),
								]}
							/>
						</div>

						<div className="mb-4">
							<h2>Misc</h2>
							<div className="flex flex-col sm:flex-row sm:items-center gap-2">
								<div>
									<label htmlFor={fields.btnColor.id}>Button Color</label>
									<ColorInput
										inputProps={getInputProps(fields.btnColor, {type: 'text'})}
										value={btnColorControl.value ?? ''}
										onValueChange={btnColorControl.change}
										colorSuggestions={presetColors}
									/>
									<ErrorList errors={fields.btnColor.errors} />
								</div>

								<div>
									<label htmlFor={fields.bgColor.id}>Background Color</label>
									<ColorInput
										inputProps={getInputProps(fields.bgColor, {type: 'text'})}
										value={bgColorControl.value ?? ''}
										onValueChange={bgColorControl.change}
										colorSuggestions={presetColors}
									/>
									<ErrorList errors={fields.bgColor.errors} />
								</div>
							</div>
						</div>

						<div className="flex flex-col mb-4">
							<label htmlFor={fields.showAttendance.id}>
								Show Attendance Count
							</label>
							<Switch
								checked={showAttendanceControl.value === 'on'}
								onCheckedChange={(checked: boolean) =>
									showAttendanceControl.change(checked ? 'on' : 'off')
								}
							/>
						</div>
					</div>

					<div className="flex flex-col sm:flex-row sm:items-center gap-2 border-t border-secondary-200 pt-4">
						<Button type="submit">Save Changes</Button>
						<Button
							type="button"
							variant="default"
							onClick={() => setOpen(false)}
						>
							Cancel
						</Button>
						<Button type="button" variant="destructive" onClick={reset}>
							Reset
						</Button>
					</div>
				</Form>
				{Object.values(lowContrastStatusByField).some(Boolean) ? (
					<Alert variant="warning" className="mt-4">
						<Alert01Icon className="size-4" />
						<AlertTitle>Low contrast detected</AlertTitle>
						<AlertDescription>
							Low contrast has been detected in the following:{' '}
							{Object.entries(lowContrastStatusByField)
								.filter(([, status]) => status)
								.map(
									([fieldName]) =>
										fieldName[0].toUpperCase() + fieldName.slice(1) + ' color',
								)
								.join(', ')}
						</AlertDescription>
					</Alert>
				) : null}
			</SheetContent>
		</Sheet>
	)
}
