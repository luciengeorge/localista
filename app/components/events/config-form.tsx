import TickMarkIcon from "@/components/icons/tick-mark-icon";
import ColorInput from '@/components/color-input'
import {ErrorList, Form} from '@/components/forms'
import XMarkIcon from '@/components/icons/x-mark-icon'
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
import FontSelect from '@/components/font-select'
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert'
import {Label} from '@/components/ui/label'
import {Switch} from '@/components/ui/switch'
import {useAsyncFetcher} from '@/hooks/use-async-fetcher'
import {EventConfigSchema} from '@/routes/api+/events+/$id+/eventConfig'
import {
	getContrastingColor,
	getTailwindColorHex,
	isLowContrast,
	shiftHexColor,
} from '@/utils/misc/colors'
import {cn} from '@/utils/misc/misc'
import {Alert01Icon, RefreshIcon} from '@hugeicons/react'
import {type Address, type FontInfo} from '@prisma/client'
import {EyeIcon} from 'lucide-react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {type PreviewEventConfig} from '../../routes/events+/p.$id+'
import {ScrollArea} from '../ui/scroll-area'
import {Tooltip, TooltipContent, TooltipTrigger} from '../ui/tooltip'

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

export function EventConfigForm({
	event,
	custom,
	onClose,
	mobile = false,
	recommendedFonts,
	setBgPreviewColor,
	setPreviewEventConfig,
}: {
	event: {
		id: string
		eventConfig: EventConfig
		address: Pick<Address, 'id'> | null
	}
	mobile?: boolean
	custom?: boolean
	setOpen?: (open: boolean) => void
	onClose?: () => void
	setBgPreviewColor?: (hex: string | undefined) => void
	setPreviewEventConfig: (config: PreviewEventConfig) => void
	recommendedFonts: FontInfo[]
}) {
	const foregroundHex = getTailwindColorHex('foreground')
	const backgroundHex = getTailwindColorHex('background')

	const defaultEventConfig = {
		font: 'default',

		titleColor: foregroundHex ?? '#292929',
		accentColor: foregroundHex ?? '#292929',
		textColor: foregroundHex ?? '#292929',
		btnColor: backgroundHex ?? '#ffffff',
		bgColor: backgroundHex ?? '#ffffff',

		showAttendance: 'on',
		showLocation: event.address ? 'on' : 'off',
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
			showLocation: !event.address
				? 'off'
				: eventConfig
					? eventConfig.showLocation
						? 'on'
						: 'off'
					: 'on',
		}
	}

	const eventConfig = event.eventConfig
	const mergedDefaultValue = mergeDefaultConfig(event.eventConfig)
	const [resetKey, setResetKey] = useState(0)

	const [form, fields] = useForm({
		id: `event-config-form-${resetKey}`,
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

	function resetForm() {
		setResetKey(prevKey => prevKey + 1)
		if (mobile && onClose) setTimeout(onClose, 200)
	}

	async function createEditSubmit() {
		if (createEditFormRef.current) {
			const data = await createEditFetcher.submit(createEditFormRef.current)
			if (data?.status === 'success') {
				resetForm()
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
			resetForm()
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

	return mobile ? (
		<>
			<ConfirmDialog
				open={confirmResetOpen}
				setOpen={setConfirmResetOpen}
				title="Reset customization?"
				description="Your event pages will return to defaults, this action can not be reversed."
				variant="warning"
				onConfirm={resetSubmit}
			/>
			<Form
				ref={createEditFormRef}
				method="POST"
				action={`/api/events/${event.id}/eventConfig`}
				{...getFormProps(form)}
				className="flex flex-col flex-grow gap-2"
			>
				<div className="absolute top-0 right-3 -translate-y-1/2 flex items-center gap-x-2 bg-transparent z-50">
					{eventConfig ? (
						<Button
							type="button"
							disabled={resetFetcher.state !== 'idle'}
							onClick={() => setConfirmResetOpen(true)}
							size="icon"
							variant="default"
							className="hover:opacity-85 text-destructive rounded-full"
						>
							<span className="sr-only">Reset</span>
							<RefreshIcon className="size-4" />
						</Button>
					) : null}
					<Button
						type="button"
						disabled={createEditFetcher.state !== 'idle'}
						onClick={createEditSubmit}
						size="icon"
						className="rounded-full"
					>
						<span className="sr-only">Save Changes</span>
						<TickMarkIcon className="size-4" />
					</Button>

					<Button
						type="button"
						variant="default"
						size="icon"
						onClick={() => {
							resetForm()
						}}
						className="rounded-full"
					>
						<span className="sr-only">Cancel</span>
						<XMarkIcon className="size-4" />
					</Button>
				</div>

				<ScrollArea dir="ltr">
					<div className="flex items-center gap-x-4 p-4 pt-5 pb-3 w-fit">
						<div className="flex flex-col items-center">
							<FontSelect
								fontSelection={fontControl.value ?? ''}
								onFontSelectionChange={newFont => fontControl.change(newFont)}
								recommendedFonts={recommendedFonts}
								rounded
							/>
							<h3
								style={{color: contrastingTextColor ?? ''}}
								className="text-xxs leading-tight"
							>
								Font
							</h3>
						</div>

						<div className="flex flex-col items-center gap-y-1">
							<ColorInput
								inputProps={getInputProps(fields.titleColor, {
									type: 'text',
								})}
								value={titleColorControl.value ?? ''}
								onValueChange={titleColorControl.change}
								colorSuggestions={presetColors}
								defaultColor={defaultEventConfig.titleColor}
								context="Title"
								rounded
							/>
							<h3
								style={{color: contrastingTextColor ?? ''}}
								className="text-xxs leading-tight"
							>
								Title
							</h3>
						</div>

						<div className="flex flex-col items-center gap-y-1">
							<ColorInput
								inputProps={getInputProps(fields.textColor, {type: 'text'})}
								value={textColorControl.value ?? ''}
								onValueChange={textColorControl.change}
								colorSuggestions={presetColors}
								defaultColor={defaultEventConfig.textColor}
								context="Text"
								rounded
							/>
							<h3
								style={{color: contrastingTextColor ?? ''}}
								className="text-xxs leading-tight"
							>
								Text
							</h3>
						</div>

						<div className="flex flex-col items-center gap-y-1">
							<ColorInput
								inputProps={getInputProps(fields.bgColor, {type: 'text'})}
								value={bgColorControl.value ?? ''}
								onValueChange={bgColorControl.change}
								colorSuggestions={presetColors}
								defaultColor={defaultEventConfig.bgColor}
								context="Background"
								rounded
							/>
							<h3
								style={{color: contrastingTextColor ?? ''}}
								className="text-xxs leading-tight"
							>
								Background
							</h3>
						</div>

						<div className="flex flex-col items-center gap-y-1">
							<ColorInput
								inputProps={getInputProps(fields.btnColor, {type: 'text'})}
								value={btnColorControl.value ?? ''}
								onValueChange={btnColorControl.change}
								colorSuggestions={presetColors}
								defaultColor={defaultEventConfig.btnColor}
								context="Button"
								rounded
							/>
							<h3
								style={{color: contrastingTextColor ?? ''}}
								className="text-xxs leading-tight"
							>
								Button
							</h3>
						</div>

						<div className="flex flex-col items-center gap-y-1">
							<div className="relative flex items-center justify-center h-14 w-14 border-2 rounded-full">
								<EyeIcon className="absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2 text-border size-[95%] z-10" />
								<Switch
									checked={showAttendanceControl.value === 'on'}
									onCheckedChange={(checked: boolean) =>
										showAttendanceControl.change(checked ? 'on' : 'off')
									}
									className="relative z-20"
								/>
							</div>
							<h3
								style={{color: contrastingTextColor ?? ''}}
								className="text-xxs leading-tight"
							>
								Attendance
							</h3>
						</div>

						<div className="flex flex-col items-center gap-y-1">
							<div className="relative flex items-center justify-center h-14 w-14 border-2 rounded-full">
								<EyeIcon className="absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2 text-border size-[95%] z-10" />
								<Switch
									checked={showLocationControl.value === 'on'}
									onCheckedChange={(checked: boolean) =>
										showLocationControl.change(checked ? 'on' : 'off')
									}
									className="relative z-20"
								/>
							</div>
							<h3
								style={{color: contrastingTextColor ?? ''}}
								className="text-xxs leading-tight"
							>
								Location
							</h3>
						</div>

						{/* {Object.values(lowContrastStatusByField).some(Boolean) ? (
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
				) : null} */}
					</div>
				</ScrollArea>
			</Form>
		</>
	) : (
		<>
			<ConfirmDialog
				open={confirmResetOpen}
				setOpen={setConfirmResetOpen}
				title="Reset customization?"
				description="Your event pages will return to defaults, this action can not be reversed."
				variant="warning"
				onConfirm={resetSubmit}
			/>
			<Form
				ref={createEditFormRef}
				method="POST"
				action={`/api/events/${event.id}/eventConfig`}
				{...getFormProps(form)}
				className="flex flex-col flex-grow gap-2"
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

				<div className="flex flex-col">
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
				<div className="flex flex-col">
					<Label
						htmlFor={fields.showLocation.id}
						style={{color: contrastingTextColor ?? ''}}
					>
						Show Location
					</Label>
					<Tooltip>
						<TooltipTrigger className="w-fit" type="button">
							<Switch
								checked={showLocationControl.value === 'on'}
								disabled={!event.address}
								onCheckedChange={(checked: boolean) =>
									showLocationControl.change(checked ? 'on' : 'off')
								}
							/>
						</TooltipTrigger>
						<TooltipContent hidden={!!event.address}>
							No address provided for this event.
						</TooltipContent>
					</Tooltip>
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

				<div className="flex flex-col-reverse lg:flex-row lg:items-center justify-end gap-2">
					{eventConfig ? (
						<Button
							type="button"
							disabled={resetFetcher.state !== 'idle'}
							variant="ghost"
							onClick={() => setConfirmResetOpen(true)}
							className={cn({
								'hover:bg-transparent hover:opacity-85 text-destructive':
									contrastingTextColor,
							})}
							style={{color: contrastingTextColor ?? ''}}
						>
							Reset
						</Button>
					) : null}
					<Button type="button" variant="default" onClick={() => resetForm()}>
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
