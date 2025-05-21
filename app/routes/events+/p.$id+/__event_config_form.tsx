import ColorInput from '@/components/color-input'
import {ErrorList, Form} from '@/components/forms'
import {Button} from '@/components/ui/button'
import {type action as createEditAction} from '@/routes/api+/events+/$id+/eventConfig'
import {type action as resetAction} from '@/routes/api+/events+/$id+/eventConfig.reset'
import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {useEffect, useRef, useState} from 'react'

import {ConfirmDialog} from '@/components/confirm_dialog'
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert'
import {Label} from '@/components/ui/label'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '@/components/ui/sheet'
import {Switch} from '@/components/ui/switch'
import {useAsyncFetcher} from '@/hooks/use-async-fetcher'
import {EventConfigSchema} from '@/routes/api+/events+/$id+/eventConfig'
import {
	getContrastingColor,
	isLowContrast,
	shiftHexColor,
} from '@/utils/misc/colors'
import {cn} from '@/utils/misc/misc'
import {Alert01Icon} from '@hugeicons/react'
import {type FontInfo} from '@prisma/client'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import FontSelect from '~/app/components/font_select'
import {type PreviewEventConfig} from '.'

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
	font: 'default',

	titleColor: '#000000',
	accentColor: '#ea560c',
	textColor: '#000000',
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
	font: string

	titleColor: string
	accentColor: string
	textColor: string
	btnColor: string
	bgColor: string

	showAttendance: boolean
	showLocation: boolean
} | null

export function FormInner({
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
	setOpen?: (open: boolean) => void
	setBgPreviewColor?: (hex: string | undefined) => void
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

	const fontControl = useInputControl(fields.font)
	const titleColorControl = useInputControl(fields.titleColor)
	const accentColorControl = useInputControl(fields.accentColor)
	const textColorControl = useInputControl(fields.textColor)
	const btnColorControl = useInputControl(fields.btnColor)
	const bgColorControl = useInputControl(fields.bgColor)
	useEffect(() => {
		setBgPreviewColor?.(bgColorControl.value)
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
				setOpen?.(false)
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
			setOpen?.(false)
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
			font: fontControl.value,
			textColor: textColorControl.value,
			titleColor: titleColorControl.value,
			accentColor: accentColorControl.value,
			btnColor: btnColorControl.value,
			bgColor: bgColorControl.value,
			showAttendance: showAttendanceControl.value === 'on',
			showLocation: showLocationControl.value === 'on',
		} as PreviewEventConfig
		setPreviewEventConfig(updatedConfig)
	}, [
		showAttendanceControl.value,
		textColorControl.value,
		titleColorControl.value,
		accentColorControl.value,
		btnColorControl.value,
		bgColorControl.value,
		eventConfig,
		setPreviewEventConfig,
		showLocationControl.value,
		fontControl.value,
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
				<div>
					<h3 style={{color: contrastingTextColor ?? ''}} className="text-sm">
						Font
					</h3>
					<FontSelect
						fontSelection={fontControl.value ?? ''}
						onFontSelectionChange={newFont => fontControl.change(newFont)}
						recommendedFonts={recommendedFonts}
					/>
				</div>

				<div className="flex items-center gap-x-2">
					<div>
						<h3 style={{color: contrastingTextColor ?? ''}} className="text-sm">
							Title
						</h3>
						<ColorInput
							inputProps={getInputProps(fields.titleColor, {
								type: 'text',
							})}
							value={titleColorControl.value ?? ''}
							onValueChange={titleColorControl.change}
							colorSuggestions={presetColors}
							defaultColor={defaultEventConfig.titleColor}
						/>
						<ErrorList errors={fields.titleColor.errors} />
					</div>

					<div>
						<h3 style={{color: contrastingTextColor ?? ''}} className="text-sm">
							Header
						</h3>
						<ColorInput
							inputProps={getInputProps(fields.accentColor, {
								type: 'text',
							})}
							value={accentColorControl.value ?? ''}
							onValueChange={accentColorControl.change}
							colorSuggestions={presetColors}
							defaultColor={defaultEventConfig.accentColor}
						/>
						<ErrorList errors={fields.accentColor.errors} />
					</div>
				</div>

				<div className="flex items-center gap-x-2">
					<div>
						<h3 style={{color: contrastingTextColor ?? ''}} className="text-sm">
							Text
						</h3>
						<ColorInput
							inputProps={getInputProps(fields.textColor, {type: 'text'})}
							value={textColorControl.value ?? ''}
							onValueChange={textColorControl.change}
							colorSuggestions={presetColors}
							defaultColor={defaultEventConfig.textColor}
						/>
						<ErrorList errors={fields.textColor.errors} />
					</div>

					<div>
						<h3 style={{color: contrastingTextColor ?? ''}} className="text-sm">
							Background Color
						</h3>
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

				<div className="grid grid-cols-2 gap-2">
					<div>
						<h3 style={{color: contrastingTextColor ?? ''}} className="text-sm">
							Button Color
						</h3>
						<ColorInput
							inputProps={getInputProps(fields.btnColor, {type: 'text'})}
							value={btnColorControl.value ?? ''}
							onValueChange={btnColorControl.change}
							colorSuggestions={presetColors}
							defaultColor={defaultEventConfig.btnColor}
						/>
						<ErrorList errors={fields.btnColor.errors} />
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
										fieldName[0]?.toUpperCase() + fieldName.slice(1) + ' color',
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
						onClick={() => setOpen?.(false)}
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
				forceMount
				style={{
					backgroundColor:
						bgPreviewColor && custom ? shiftHexColor(bgPreviewColor) : '',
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
