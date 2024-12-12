import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {useLoaderData} from '@remix-run/react'
import {useEffect, useRef, useState} from 'react'
import ColorInput from '~/components/color_input'
import FontSelect from '~/components/font_select'
import FontSizeSelect from '~/components/font_size_select'
import {ErrorList, Form} from '~/components/forms'
import {Button} from '~/components/ui/button'
import {type action as createEditAction} from '../api+/events+/$id+/eventConfig'
import {type action as resetAction} from '../api+/events+/$id+/eventConfig.reset'

import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {ConfirmDialog} from '~/components/confirm_dialog'
import {ScrollArea} from '~/components/ui/scroll-area'
import {Switch} from '~/components/ui/switch'
import {useAsyncFetcher} from '~/hooks/use_async_fetcher'
import {EventConfigSchema} from '../api+/events+/$id+/eventConfig'
import {
	RelativeFontSizeValuesByType,
	type PreviewEventConfig,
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

export default function EventConfigForm({
	setOpen,
	setPreviewEventConfig,
}: {
	setOpen: (open: boolean) => void
	setPreviewEventConfig: (config: PreviewEventConfig) => void
}) {
	const {id: eventId, event, recommendedFonts} = useLoaderData<typeof loader>()

	const createEditFormRef = useRef<HTMLFormElement | null>(null)
	const createEditFetcher = useAsyncFetcher<typeof createEditAction>()

	const csrfToken = useAuthenticityToken()
	const resetFetcher = useAsyncFetcher<typeof resetAction>()
	const [confirmResetOpen, setConfirmResetOpen] = useState(false)

	function reloadAfterDelay(delay?: number) {
		setTimeout(() => {
			window.location.reload()
		}, delay ?? 1000)
	}

	async function createEditSubmit() {
		if (createEditFormRef.current) {
			const data = await createEditFetcher.submit(createEditFormRef.current)
			if (data?.status === 'success') {
				setOpen(false)
				reloadAfterDelay(1000)
			}
		}
	}

	async function resetSubmit() {
		const formData = new FormData()
		formData.append('csrf', csrfToken)
		const data = await resetFetcher.submit(formData, {
			action: `/api/events/${eventId}/eventConfig/reset`,
			method: 'POST',
		})
		if (data?.status === 'success') {
			setOpen(false)
			setConfirmResetOpen(false)
			reloadAfterDelay(1000)
		}
	}

	const eventConfig = event.eventConfig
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
	}

	const [form, fields] = useForm({
		id: 'event-config-form',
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
			showAttendance: eventConfig
				? eventConfig.showAttendance
					? 'on'
					: 'off'
				: 'on',
		},
		onSubmit(e, {formData}) {
			console.log('Submit Event: ', e)
			console.log('Form Data on submit: ', formData)
		},
		onSubmit(e, {formData}) {
			console.log('Submit Event: ', e)
			console.log('Form Data on submit: ', formData)
		},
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

	const showAttendanceControl = useInputControl(fields.showAttendance)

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
		} as PreviewEventConfig

		console.log(
			'Preview config being sent to public event page: ',
			updatedConfig,
		)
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
				action={`/api/events/${eventId}/eventConfig`}
				{...getFormProps(form)}
				className="flex flex-col h-full max-h-[90svh]"
			>
				<ScrollArea className="flex-shrink my-4">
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
				</ScrollArea>

				<div className="flex flex-col sm:flex-row sm:items-center gap-2 border-t border-secondary-200 pt-4">
					<Button
						type="button"
						disabled={createEditFetcher.state !== 'idle'}
						onClick={createEditSubmit}
					>
						Save Changes
					</Button>
					<Button
						type="button"
						variant="default"
						onClick={() => setOpen(false)}
					>
						Cancel
					</Button>
					{eventConfig ? (
						<Button
							type="button"
							disabled={resetFetcher.state !== 'idle'}
							variant="warning"
							onClick={() => setConfirmResetOpen(true)}
						>
							Reset
						</Button>
					) : null}
				</div>
			</Form>
		</>
	)
}
