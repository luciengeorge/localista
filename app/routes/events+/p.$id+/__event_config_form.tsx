import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {useEffect, useRef, useState} from 'react'
import ColorInput from '~/components/color_input'
import FontSelect from '~/components/font_select'
import FontSizeSelect from '~/components/font_size_select'
import {ErrorList, Form} from '~/components/forms'
import {Button} from '~/components/ui/button'
import {type action as createEditAction} from '~/routes/api+/events+/$id+/eventConfig'
import {type action as resetAction} from '~/routes/api+/events+/$id+/eventConfig.reset'

import {Alert01Icon} from '@hugeicons/react'
import {type FontInfo} from '@prisma/client'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {ConfirmDialog} from '~/components/confirm_dialog'
import {Alert, AlertDescription, AlertTitle} from '~/components/ui/alert'
import {Label} from '~/components/ui/label'
import {ScrollArea} from '~/components/ui/scroll-area'
import {
	Sheet,
	SheetContent,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {Switch} from '~/components/ui/switch'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {EventConfigSchema} from '~/routes/api+/events+/$id+/eventConfig'
import {getContrastingColor, isLowContrast, shiftHexColor} from '~/utils/colors'
import {cn} from '~/utils/misc'
import {RelativeFontSizeValuesByType, type PreviewEventConfig} from '.'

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

const defaultEventConfig = {
	titleColor: '#000000',
	titleFont: 'default',
	titleFontSize: 'larger',

	accentColor: '#ea560c',
	accentFont: 'default',
	accentFontSize: 'larger',

	textColor: '#000000',
	textFont: 'default',
	textFontSize: 'normal',

	btnColor: '#ea560c',
	bgColor: '#ffffff',
	showAttendance: 'on',
	showLocation: 'on',
}

function mergeDefaultConfig(
	eventConfig: EventConfig,
	defaultConfig = defaultEventConfig,
) {
	return {
		...defaultConfig,
		...eventConfig,
		showAttendance: eventConfig
			? eventConfig.showAttendance
				? 'on'
				: 'off'
			: 'on',
		showLocation: eventConfig
			? eventConfig.showLocation
				? 'on'
				: 'off'
			: 'on',
	}
}

type EventConfig = {
	titleColor: string
	titleFont: string
	titleFontSize: string
	accentColor: string
	accentFont: string
	accentFontSize: string
	textColor: string
	textFont: string
	textFontSize: string
	btnColor: string
	bgColor: string
	showAttendance: boolean
	showLocation: boolean
} | null

function FormInner({
	event,
	custom,
	recommendedFonts,
	setOpen,
	setBgPreviewColor,
	setPreviewEventConfig,
}: {
	event: {
		id: string
		eventConfig: EventConfig
	}
	custom?: boolean
	setOpen: (open: boolean) => void
	setBgPreviewColor: (hex: string | undefined) => void
	setPreviewEventConfig: (config: PreviewEventConfig) => void
	recommendedFonts: FontInfo[]
}) {
	const eventConfig = event.eventConfig
	const mergedDefaultValue = mergeDefaultConfig(event.eventConfig)

	const [form, fields] = useForm({
		id: 'event-config-form',
		constraint: getZodConstraint(EventConfigSchema),
		defaultValue: mergedDefaultValue,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: EventConfigSchema})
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
	useEffect(() => {
		setBgPreviewColor(bgColorControl.value)
	}, [bgColorControl, setBgPreviewColor])

	const showAttendanceControl = useInputControl(fields.showAttendance)
	const showLocationControl = useInputControl(fields.showLocation)

	const createEditFormRef = useRef<HTMLFormElement | null>(null)
	const createEditFetcher = useAsyncFetcher<typeof createEditAction>()

	const csrfToken = useAuthenticityToken()
	const resetFetcher = useAsyncFetcher<typeof resetAction>()
	const [confirmResetOpen, setConfirmResetOpen] = useState(false)

	async function createEditSubmit() {
		if (createEditFormRef.current) {
			const data = await createEditFetcher.submit(createEditFormRef.current)
			if (data?.status === 'success') {
				setOpen(false)
			}
		}
	}

	async function resetSubmit() {
		const formData = new FormData()
		formData.append('csrf', csrfToken)
		const data = await resetFetcher.submit(formData, {
			action: `/api/events/${event.id}/eventConfig/reset`,
			method: 'POST',
		})
		if (data?.status === 'success') {
			setOpen(false)
			setConfirmResetOpen(false)
		}
	}

	const lowContrastStatusByField = {
		title: isLowContrast(
			titleColorControl.value ?? defaultEventConfig.titleColor,
			bgColorControl.value ?? defaultEventConfig.bgColor,
		),
		accent: isLowContrast(
			accentColorControl.value ?? defaultEventConfig.accentColor,
			bgColorControl.value ?? defaultEventConfig.bgColor,
		),
		text: isLowContrast(
			textColorControl.value ?? defaultEventConfig.textColor,
			bgColorControl.value ?? defaultEventConfig.bgColor,
		),
	}

	const contrastingTextColor =
		bgColorControl.value && custom
			? getContrastingColor(shiftHexColor(bgColorControl.value), 'high')
			: undefined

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
			showLocation: showLocationControl.value === 'on',
		} as PreviewEventConfig
		setPreviewEventConfig(updatedConfig)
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
		setPreviewEventConfig,
		showLocationControl.value,
	])

	return (
		<>
			<ConfirmDialog
				open={confirmResetOpen}
				setOpen={setConfirmResetOpen}
				title="Reset changes?"
				description="Your event page will return to return to defaults, this action can not be reversed."
				variant="warning"
				onConfirm={resetSubmit}
			/>
			<Form
				ref={createEditFormRef}
				method="POST"
				action={`/api/events/${event.id}/eventConfig`}
				{...getFormProps(form)}
				className="flex flex-col flex-grow"
			>
				<ScrollArea className="h-1/2 flex-grow py-4">
					<div className="mb-4">
						<h3 style={{color: contrastingTextColor ?? ''}}>Title</h3>
						<div className="flex flex-col sm:flex-row sm:items-center gap-2">
							<div>
								<ColorInput
									inputProps={getInputProps(fields.titleColor, {
										type: 'text',
									})}
									value={titleColorControl.value ?? ''}
									onValueChange={titleColorControl.change}
									colorSuggestions={presetColors}
									defaultColor={defaultEventConfig.titleColor}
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
						<h3 style={{color: contrastingTextColor ?? ''}}>Header</h3>
						<div className="flex flex-col sm:flex-row sm:items-center gap-2">
							<div>
								<ColorInput
									inputProps={getInputProps(fields.accentColor, {
										type: 'text',
									})}
									value={accentColorControl.value ?? ''}
									onValueChange={accentColorControl.change}
									colorSuggestions={presetColors}
									defaultColor={defaultEventConfig.accentColor}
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
						<h3 style={{color: contrastingTextColor ?? ''}}>Text</h3>
						<div className="flex flex-col sm:flex-row sm:items-center gap-2">
							<div>
								<ColorInput
									inputProps={getInputProps(fields.textColor, {type: 'text'})}
									value={textColorControl.value ?? ''}
									onValueChange={textColorControl.change}
									colorSuggestions={presetColors}
									defaultColor={defaultEventConfig.textColor}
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
						<h2 style={{color: contrastingTextColor ?? ''}}>Misc</h2>
						<div className="flex flex-col sm:flex-row sm:items-center gap-2">
							<div>
								<Label
									htmlFor={fields.btnColor.id}
									style={{color: contrastingTextColor ?? ''}}
								>
									Button Color
								</Label>
								<ColorInput
									inputProps={getInputProps(fields.btnColor, {type: 'text'})}
									value={btnColorControl.value ?? ''}
									onValueChange={btnColorControl.change}
									colorSuggestions={presetColors}
									defaultColor={defaultEventConfig.btnColor}
								/>
								<ErrorList errors={fields.btnColor.errors} />
							</div>

							<div>
								<Label
									htmlFor={fields.bgColor.id}
									style={{color: contrastingTextColor ?? ''}}
								>
									Background Color
								</Label>
								<ColorInput
									inputProps={getInputProps(fields.bgColor, {type: 'text'})}
									value={bgColorControl.value ?? ''}
									onValueChange={bgColorControl.change}
									colorSuggestions={presetColors}
									defaultColor={defaultEventConfig.bgColor}
								/>
								<ErrorList errors={fields.bgColor.errors} />
							</div>
						</div>
					</div>

					<div className="flex flex-col mb-4">
						<Label
							htmlFor={fields.showAttendance.id}
							style={{color: contrastingTextColor ?? ''}}
						>
							Show Attendance Count
						</Label>
						<Switch
							checked={showAttendanceControl.value === 'on'}
							onCheckedChange={(checked: boolean) =>
								showAttendanceControl.change(checked ? 'on' : 'off')
							}
						/>
					</div>
					<div className="flex flex-col mb-4">
						<Label
							htmlFor={fields.showLocation.id}
							style={{color: contrastingTextColor ?? ''}}
						>
							Show Location
						</Label>
						<Switch
							checked={showLocationControl.value === 'on'}
							onCheckedChange={(checked: boolean) =>
								showLocationControl.change(checked ? 'on' : 'off')
							}
						/>
					</div>
				</ScrollArea>

				<SheetFooter className="flex flex-col gap-y-3 border-secondary-200">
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
											fieldName[0].toUpperCase() +
											fieldName.slice(1) +
											' color',
									)
									.join(', ')}
							</AlertDescription>
						</Alert>
					) : null}
					<div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2">
						{eventConfig ? (
							<Button
								type="button"
								disabled={resetFetcher.state !== 'idle'}
								variant="ghost"
								onClick={() => setConfirmResetOpen(true)}
								className={cn({
									'hover:bg-transparent hover:opacity-85': contrastingTextColor,
								})}
								style={{color: contrastingTextColor ?? ''}}
							>
								Reset
							</Button>
						) : null}
						<Button
							type="button"
							variant="default"
							onClick={() => setOpen(false)}
						>
							Cancel
						</Button>
						<Button
							type="button"
							disabled={createEditFetcher.state !== 'idle'}
							onClick={createEditSubmit}
						>
							Save Changes
						</Button>
					</div>
				</SheetFooter>
			</Form>
		</>
	)
}

export default function EventConfigForm({
	event,
	custom,
	recommendedFonts,
	open,
	setOpen,
	setPreviewEventConfig,
}: {
	event: {
		id: string
		eventConfig: EventConfig
	}
	custom?: boolean
	open: boolean
	setOpen: (open: boolean) => void
	setPreviewEventConfig: (config: PreviewEventConfig) => void
	recommendedFonts: FontInfo[]
}) {
	const [bgPreviewColor, setBgPreviewColor] = useState<string | undefined>(
		undefined,
	)
	const contrastingTextColor =
		bgPreviewColor && custom
			? getContrastingColor(shiftHexColor(bgPreviewColor), 'high')
			: undefined
	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetContent
				className="transition-none bg-white"
				overlay={false}
				forceMount
				style={{
					backgroundColor:
						bgPreviewColor && custom ? shiftHexColor(bgPreviewColor) : '',
					borderColor:
						bgPreviewColor && custom ? shiftHexColor(bgPreviewColor, 75) : '',
				}}
				closeProps={{style: {color: contrastingTextColor ?? ''}}}
			>
				<SheetHeader>
					<SheetTitle
						style={{
							color:
								bgPreviewColor && custom
									? getContrastingColor(
											shiftHexColor(bgPreviewColor),
											'very high',
										)
									: '',
						}}
					>
						Customise Your Pages Theme
					</SheetTitle>
				</SheetHeader>
				<FormInner
					event={event}
					recommendedFonts={recommendedFonts}
					setPreviewEventConfig={setPreviewEventConfig}
					setBgPreviewColor={setBgPreviewColor}
					setOpen={setOpen}
					custom={custom}
				/>
			</SheetContent>
		</Sheet>
	)
}
