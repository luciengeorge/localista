import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {ColorPickerIcon} from '@hugeicons/react'
import {useLoaderData} from '@remix-run/react'
import {useCallback, useEffect, useState} from 'react'
import {HexColorPicker} from 'react-colorful'
import {ErrorList, Form} from '~/components/forms'
import {Button} from '~/components/ui/button'
import {Input} from '~/components/ui/input'
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectTrigger,
	SelectValue,
} from '~/components/ui/select'
import {getContrastingTextColor} from '~/utils/colors'
import {availableFonts, EventConfigSchema, fontSizes} from './$id.eventConfig'
import {type loader} from './p.$id'

interface Props {
	close: () => void
}

const EventConfigForm = (props: Props) => {
	const {close} = props
	const {id, event} = useLoaderData<typeof loader>()
	const eventConfig = event.eventConfig
	const eventId = id
	console.log('event config form id', id)
	const closePalletesOnOutsideClick = useCallback((e: MouseEvent) => {
		if (e.target) {
			const target = e.target as HTMLElement
			if (
				target.id !== 'accent-color-pallete' &&
				target.id !== 'accent-color-pallete-toggle' &&
				!target.closest('#accent-color-pallete')
			) {
				setAccentColorPalleteOpen(false)
			}
			if (
				target.id !== 'text-color-pallete' &&
				target.id !== 'text-color-pallete-toggle' &&
				!target.closest('#text-color-pallete')
			) {
				setTextColorPalleteOpen(false)
			}
			if (
				target.id !== 'bg-color-pallete' &&
				target.id !== 'bg-color-pallete-toggle' &&
				!target.closest('#bg-color-pallete')
			) {
				setBgColorPalleteOpen(false)
			}
		}
	}, [])

	useEffect(() => {
		document.body.classList.add('!pointer-events-auto')

		document.addEventListener('click', closePalletesOnOutsideClick)

		return () =>
			document.removeEventListener('click', closePalletesOnOutsideClick)
	}, [closePalletesOnOutsideClick])

	const [form, fields] = useForm({
		id: 'customise-page-form',
		constraint: getZodConstraint(EventConfigSchema),
		defaultValue: {
			textColor: eventConfig?.textColor ?? '#000000',
			accentColor: eventConfig?.accentColor ?? '#ea560c', // * localista orange hexCode
			bgColor: eventConfig?.bgColor ?? '#F5EDE5',
			fontSize: eventConfig?.fontSize ?? '20px',
			fontFamily: eventConfig?.fontFamily ?? 'Arial',
			showAttendance: eventConfig?.showAttendance ?? true,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: EventConfigSchema})
		},
		onSubmit() {
			console.log('submitting')
		},
	})

	const bgColorControl = useInputControl(fields.bgColor)
	const [bgColorPalleteOpen, setBgColorPalleteOpen] = useState<boolean>(false)

	const accentColorControl = useInputControl(fields.accentColor)
	const [accentColorPalleteOpen, setAccentColorPalleteOpen] =
		useState<boolean>(false)

	const textColorControl = useInputControl(fields.textColor)
	const [textColorPalleteOpen, setTextColorPalleteOpen] =
		useState<boolean>(false)

	const fontFamilyControl = useInputControl(fields.fontFamily)
	const selectedFontObject = fontFamilyControl.value
		? availableFonts.find(font => font.cssName === fontFamilyControl.value)!
		: availableFonts[0]

	const fontSizeControl = useInputControl(fields.fontSize)

	return (
		<Form
			method="POST"
			action={`/events/${eventId}/eventConfig`}
			{...getFormProps(form)}
		>
			<div className="mb-4">
				<label htmlFor={fields.accentColor.id}>Header/Icon Color</label>
				<div className="relative w-fit h-fit">
					<Input
						{...getInputProps(fields.accentColor, {type: 'text'})}
						id={fields.accentColor.id}
						defaultValue={'#ea560c'}
						onChange={e => accentColorControl.change(e.target.value)}
						className={getContrastingTextColor(
							accentColorControl.value || '#ea560c',
						)}
						style={{
							backgroundColor: accentColorControl.value || '#000000',
							color: getContrastingTextColor(
								accentColorControl.value || '#000000',
							),
						}}
					/>
					<Button
						type="button"
						variant={null}
						id={`accent-color-pallete-toggle`}
						onClick={() => setAccentColorPalleteOpen(!accentColorPalleteOpen)}
						className="absolute right-2 top-1/2 -translate-y-1/2 p-2 !bg-transparent !border-none !outline-none"
					>
						<ColorPickerIcon
							className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
							color={getContrastingTextColor(
								accentColorControl.value || '#000000',
							)}
						/>
					</Button>
					<HexColorPicker
						id={`accent-color-pallete`}
						color={accentColorControl.value}
						onChange={accentColorControl.change}
						className={`${accentColorPalleteOpen ? '' : 'opacity-0 pointer-events-none touch-none'}
                        !absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2]`}
					/>
				</div>
				<ErrorList errors={fields.accentColor.errors} />
			</div>

			<div className="mb-4">
				<label htmlFor={fields.textColor.id}>Text Color</label>
				<div className="relative w-fit h-fit">
					<Input
						{...getInputProps(fields.textColor, {type: 'text'})}
						id={fields.textColor.id}
						defaultValue={'#FFFF'}
						onChange={e => textColorControl.change(e.target.value)}
						style={{
							backgroundColor: textColorControl.value || '#000000',
							color: getContrastingTextColor(
								textColorControl.value || '#000000',
							),
						}}
					/>
					<Button
						type="button"
						variant={null}
						id={`text-color-pallete-toggle`}
						onClick={() => setTextColorPalleteOpen(!textColorPalleteOpen)}
						className="absolute right-2 top-1/2 -translate-y-1/2 p-2 !bg-transparent !border-none !outline-none"
					>
						<ColorPickerIcon
							className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
							color={getContrastingTextColor(
								textColorControl.value || '#000000',
							)}
						/>
					</Button>
					<HexColorPicker
						id={`text-color-pallete`}
						color={textColorControl.value}
						onChange={textColorControl.change}
						className={`${textColorPalleteOpen ? '' : 'opacity-0 pointer-events-none touch-none'}
                        !absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2]`}
					/>
				</div>
				<ErrorList errors={fields.textColor.errors} />
			</div>

			<div className="mb-4">
				<label htmlFor={fields.bgColor.id}>Background Color</label>
				<div className="relative w-fit h-fit">
					<Input
						{...getInputProps(fields.bgColor, {type: 'text'})}
						id={fields.bgColor.id}
						defaultValue={'#FFFF'}
						onChange={e => bgColorControl.change(e.target.value)}
						className={getContrastingTextColor(
							bgColorControl.value || '#000000',
						)}
						style={{
							backgroundColor: bgColorControl.value || '#000000',
							color: getContrastingTextColor(bgColorControl.value || '#000000'),
						}}
					/>
					<Button
						type="button"
						variant={null}
						id={`bg-color-pallete-toggle`}
						onClick={() => setBgColorPalleteOpen(!bgColorPalleteOpen)}
						className="absolute right-2 top-1/2 -translate-y-1/2 p-2 !bg-transparent !border-none !outline-none"
					>
						<ColorPickerIcon
							className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
							color={getContrastingTextColor(bgColorControl.value || '#000000')}
						/>
					</Button>
					<HexColorPicker
						id={`bg-color-pallete`}
						color={bgColorControl.value}
						onChange={bgColorControl.change}
						className={`${bgColorPalleteOpen ? '' : 'opacity-0 pointer-events-none touch-none'}
                        !absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2]`}
					/>
				</div>
				<ErrorList errors={fields.bgColor.errors} />
			</div>

			<div className="flex flex-col mb-4">
				<label htmlFor={fields.fontFamily.id}>Font</label>
				<div
					style={{
						fontFamily: `${selectedFontObject.cssName}, ${selectedFontObject.serif ? 'serif' : 'sans-serif'}`,
					}}
				>
					<Select
						{...getInputProps(fields.fontFamily, {type: 'text'})}
						onValueChange={(newValue: string) =>
							fontFamilyControl.change(newValue)
						}
						defaultValue={availableFonts[0].cssName}
					>
						<SelectTrigger onClick={e => false}>
							<SelectValue placeholder="Select a font" />
						</SelectTrigger>
						<SelectContent>
							<SelectGroup>
								<SelectLabel>Fonts</SelectLabel>
								{availableFonts.map(font => (
									<SelectItem
										key={`font-option-${font.name}`}
										value={font.cssName}
										style={{
											fontFamily: `${font.cssName}, ${font.serif ? 'serif' : 'sans-serif'}`,
										}}
									>
										{font.name}
									</SelectItem>
								))}
							</SelectGroup>
						</SelectContent>
					</Select>
				</div>
				<ErrorList errors={fields.fontFamily.errors} />
			</div>

			<div className="flex flex-col mb-4">
				<label htmlFor={fields.fontSize.id}>Text Size</label>
				<Select
					{...getInputProps(fields.fontSize, {type: 'text'})}
					onValueChange={(newValue: string) => fontSizeControl.change(newValue)}
					defaultValue={fontSizes[0].value}
				>
					<SelectTrigger onClick={e => false}>
						<SelectValue
							placeholder="Select a text size"
							defaultValue={fontSizes[0].value}
						/>
					</SelectTrigger>
					<SelectContent>
						<SelectGroup>
							<SelectLabel>Text Size</SelectLabel>
							{fontSizes.map(size => (
								<SelectItem key={`font-option-${size.name}`} value={size.value}>
									<p
										style={{
											fontSize: `${size.value} !important`,
										}}
									>
										{size.name}
									</p>
								</SelectItem>
							))}
						</SelectGroup>
					</SelectContent>
				</Select>
				<ErrorList errors={fields.fontSize.errors} />
			</div>

			<Input {...getInputProps(fields.showAttendance, {type: 'hidden'})} />

			<div className="flex items-center gap-x-2">
				<Button type="submit">Save Changes</Button>
				<Button
					type="button"
					variant="default"
					onClick={() => (close ? close() : null)}
				>
					Cancel
				</Button>
			</div>
		</Form>
	)
}

export default EventConfigForm
