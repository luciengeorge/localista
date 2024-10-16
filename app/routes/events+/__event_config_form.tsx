import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {
	ColorPickerIcon,
	PaintBoardIcon,
	Tick02Icon,
	UnfoldMoreIcon,
} from '@hugeicons/react'
import {useFetcher, useLoaderData} from '@remix-run/react'
import {useCallback, useEffect, useState} from 'react'
import {HexColorPicker} from 'react-colorful'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {ErrorList, Form} from '~/components/forms'
import {Label} from '~/components/label'
import {Button} from '~/components/ui/button'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from '~/components/ui/command'
import {Input} from '~/components/ui/input'
import {Popover, PopoverContent, PopoverTrigger} from '~/components/ui/popover'
import {ScrollArea} from '~/components/ui/scroll-area'
import {type action as fontAction} from '~/routes/api+/fonts+/search'
import {getContrastingTextColor} from '~/utils/colors'
import {cn} from '~/utils/misc'
import {EventConfigSchema, fontSizes} from './$id.eventConfig'
import {type loader} from './p.$id'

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

const presetFonts = ['Poppins', 'DM Sans', 'Roboto', 'Raleway', 'Urbanist']

interface Props {
	close: () => void
}

const EventConfigForm = (props: Props) => {
	const {close} = props

	const {id, event} = useLoaderData<typeof loader>()
	const eventId = id
	const eventConfig = event.eventConfig

	const fontFetcher = useFetcher<typeof fontAction>()
	const csrfToken = useAuthenticityToken()

	const onFontSearchChange = useCallback(
		(query: string) => {
			const formData = new FormData()
			formData.append('query', query)
			formData.append('csrf', csrfToken)
			fontFetcher.submit(formData, {
				method: 'POST',
				action: '/api/fonts/search',
				encType: 'multipart/form-data',
			})
		},
		[fontFetcher, csrfToken],
	)

	const closePresetsOnOutsideClick = useCallback((e: MouseEvent) => {
		if (e.target) {
			const target = e.target as HTMLElement
			if (
				target.id !== 'title-color-presets' &&
				target.id !== 'title-color-presets-toggle' &&
				!target.closest('#title-color-presets')
			) {
				setTitleColorPresetsOpen(false)
			}
			if (
				target.id !== 'accent-color-presets' &&
				target.id !== 'accent-color-presets-toggle' &&
				!target.closest('#accent-color-presets')
			) {
				setAccentColorPresetsOpen(false)
			}
			if (
				target.id !== 'btn-color-presets' &&
				target.id !== 'btn-color-presets-toggle' &&
				!target.closest('#btn-color-presets')
			) {
				setBtnColorPresetsOpen(false)
			}
			if (
				target.id !== 'text-color-presets' &&
				target.id !== 'text-color-presets-toggle' &&
				!target.closest('#text-color-presets')
			) {
				setTextColorPresetsOpen(false)
			}
			if (
				target.id !== 'bg-color-presets' &&
				target.id !== 'bg-color-presets-toggle' &&
				!target.closest('#bg-color-presets')
			) {
				setBgColorPresetsOpen(false)
			}
		}
	}, [])

	const closePalletesOnOutsideClick = useCallback((e: MouseEvent) => {
		if (e.target) {
			const target = e.target as HTMLElement
			if (
				target.id !== 'title-color-pallete' &&
				target.id !== 'title-color-pallete-toggle' &&
				!target.closest('#title-color-pallete')
			) {
				setTitleColorPalleteOpen(false)
			}
			if (
				target.id !== 'accent-color-pallete' &&
				target.id !== 'accent-color-pallete-toggle' &&
				!target.closest('#accent-color-pallete')
			) {
				setAccentColorPalleteOpen(false)
			}
			if (
				target.id !== 'btn-color-pallete' &&
				target.id !== 'btn-color-pallete-toggle' &&
				!target.closest('#btn-color-pallete')
			) {
				setBtnColorPalleteOpen(false)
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

		const callbacks = [closePresetsOnOutsideClick, closePalletesOnOutsideClick]

		callbacks.forEach(callback => {
			document.addEventListener('click', callback)
		})

		return () => {
			callbacks.forEach(callback => {
				document.removeEventListener('click', callback)
			})
		}
	}, [closePresetsOnOutsideClick, closePalletesOnOutsideClick])

	const [form, fields] = useForm({
		id: 'customise-page-form',
		constraint: getZodConstraint(EventConfigSchema),
		defaultValue: {
			textColor: eventConfig?.textColor ?? '#000000',
			titleColor: eventConfig?.titleColor ?? '#ea560c',
			accentColor: eventConfig?.accentColor ?? '#ea560c', // * localista orange hexCode
			btnColor: eventConfig?.btnColor ?? '#ea560c',
			bgColor: eventConfig?.bgColor ?? '#F5EDE5',
			fontSize: eventConfig?.fontSize ?? '20px',
			fontFamily: eventConfig?.fontFamily,
			showAttendance: eventConfig?.showAttendance ?? true,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: EventConfigSchema})
		},
	})

	const bgColorControl = useInputControl(fields.bgColor)
	const [bgColorPalleteOpen, setBgColorPalleteOpen] = useState<boolean>(false)
	const [bgColorPresetsOpen, setBgColorPresetsOpen] = useState<boolean>(false)

	const titleColorControl = useInputControl(fields.titleColor)
	const [titleColorPalleteOpen, setTitleColorPalleteOpen] =
		useState<boolean>(false)
	const [titleColorPresetsOpen, setTitleColorPresetsOpen] =
		useState<boolean>(false)

	const accentColorControl = useInputControl(fields.accentColor)
	const [accentColorPalleteOpen, setAccentColorPalleteOpen] =
		useState<boolean>(false)
	const [accentColorPresetsOpen, setAccentColorPresetsOpen] =
		useState<boolean>(false)

	const btnColorControl = useInputControl(fields.btnColor)
	const [btnColorPalleteOpen, setBtnColorPalleteOpen] = useState<boolean>(false)
	const [btnColorPresetsOpen, setBtnColorPresetsOpen] = useState<boolean>(false)

	const textColorControl = useInputControl(fields.textColor)
	const [textColorPalleteOpen, setTextColorPalleteOpen] =
		useState<boolean>(false)
	const [textColorPresetsOpen, setTextColorPresetsOpen] =
		useState<boolean>(false)

	const fontFamilyControl = useInputControl(fields.fontFamily)
	const [fontFamilyPopoverOpen, setFontFamilyPopoverOpen] =
		useState<boolean>(false)

	const fontSizeControl = useInputControl(fields.fontSize)

	return (
		<Form
			method="POST"
			action={`/events/${eventId}/eventConfig`}
			{...getFormProps(form)}
		>
			<div className="mb-4">
				<label htmlFor={fields.titleColor.id}>Title Color</label>
				<div className="relative w-fit h-fit">
					<Input
						{...getInputProps(fields.titleColor, {type: 'text'})}
						id={fields.titleColor.id}
						defaultValue={'#ea560c'}
						onChange={e => titleColorControl.change(e.target.value)}
						className="border-secondary"
						style={{
							backgroundColor: titleColorControl.value || '#000000',
							color: getContrastingTextColor(
								titleColorControl.value || '#000000',
							),
						}}
					/>
					<div className="flex items-center gap-x-1 absolute right-2 top-1/2 -translate-y-1/2">
						<Button
							type="button"
							variant={null}
							id={`title-color-presets-toggle`}
							onClick={() => setTitleColorPresetsOpen(!titleColorPresetsOpen)}
							className="p-1 !bg-transparent !border-none !outline-none"
						>
							<PaintBoardIcon
								className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
								color={getContrastingTextColor(
									titleColorControl.value || '#000000',
								)}
							/>
						</Button>
						<Button
							type="button"
							variant={null}
							id={`title-color-pallete-toggle`}
							onClick={() => setTitleColorPalleteOpen(!titleColorPalleteOpen)}
							className="p-1 !bg-transparent !border-none !outline-none"
						>
							<ColorPickerIcon
								className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
								color={getContrastingTextColor(
									titleColorControl.value || '#000000',
								)}
							/>
						</Button>
					</div>
					<ScrollArea
						id={`title-color-presets`}
						className={`!absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2]
                       w-[150px] max-h-[200px] overflow-y-auto h-fit flex flex-col bg-white rounded-lg border border-secondary
                       ${titleColorPresetsOpen ? '' : 'opacity-0 pointer-events-none touch-none'}`}
					>
						{presetColors.map(color => {
							const selected = titleColorControl.value === color
							return (
								<button
									key={`bg-color-option-${color}`}
									type="button"
									className={`w-full flex items-center justify-around  p-2 border-secondary ${selected ? 'border' : ''}`}
									onClick={() => titleColorControl.change(color)}
								>
									<div
										className="w-[16px] h-auto aspect-square rounded-sm border border-secondary"
										style={{backgroundColor: color}}
									></div>
									{color}
								</button>
							)
						})}
					</ScrollArea>
					<HexColorPicker
						id={`title-color-pallete`}
						color={titleColorControl.value}
						onChange={titleColorControl.change}
						className={`${titleColorPalleteOpen ? '' : 'opacity-0 pointer-events-none touch-none'}
                        !absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2]`}
					/>
				</div>
				<ErrorList errors={fields.titleColor.errors} />
			</div>

			<div className="mb-4">
				<label htmlFor={fields.accentColor.id}>Header/Icon Color</label>
				<div className="relative w-fit h-fit">
					<Input
						{...getInputProps(fields.accentColor, {type: 'text'})}
						id={fields.accentColor.id}
						defaultValue={'#ea560c'}
						onChange={e => accentColorControl.change(e.target.value)}
						className="border-secondary"
						style={{
							backgroundColor: accentColorControl.value || '#000000',
							color: getContrastingTextColor(
								accentColorControl.value || '#000000',
							),
						}}
					/>
					<div className="flex items-center gap-x-1 absolute right-2 top-1/2 -translate-y-1/2">
						<Button
							type="button"
							variant={null}
							id={`accent-color-presets-toggle`}
							onClick={() => setAccentColorPresetsOpen(!accentColorPresetsOpen)}
							className="p-1 !bg-transparent !border-none !outline-none"
						>
							<PaintBoardIcon
								className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
								color={getContrastingTextColor(
									accentColorControl.value || '#000000',
								)}
							/>
						</Button>
						<Button
							type="button"
							variant={null}
							id={`accent-color-pallete-toggle`}
							onClick={() => setAccentColorPalleteOpen(!accentColorPalleteOpen)}
							className="p-1 !bg-transparent !border-none !outline-none"
						>
							<ColorPickerIcon
								className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
								color={getContrastingTextColor(
									accentColorControl.value || '#000000',
								)}
							/>
						</Button>
					</div>
					<ScrollArea
						id={`accent-color-presets`}
						className={`!absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2]
                       w-[150px] max-h-[200px] overflow-y-auto h-fit flex flex-col bg-white rounded-lg border border-secondary
                       ${accentColorPresetsOpen ? '' : 'opacity-0 pointer-events-none touch-none'}`}
					>
						{presetColors.map(color => {
							const selected = textColorControl.value === color
							return (
								<button
									key={`bg-color-option-${color}`}
									type="button"
									className={`w-full flex items-center justify-around  p-2 border-secondary ${selected ? 'border' : ''}`}
									onClick={() => accentColorControl.change(color)}
								>
									<div
										className="w-[16px] h-auto aspect-square rounded-sm border border-secondary"
										style={{backgroundColor: color}}
									></div>
									{color}
								</button>
							)
						})}
					</ScrollArea>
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
				<label htmlFor={fields.btnColor.id}>Button Color</label>
				<div className="relative w-fit h-fit">
					<Input
						{...getInputProps(fields.btnColor, {type: 'text'})}
						id={fields.btnColor.id}
						defaultValue={'#ea560c'}
						onChange={e => btnColorControl.change(e.target.value)}
						className="border-secondary"
						style={{
							backgroundColor: btnColorControl.value || '#000000',
							color: getContrastingTextColor(
								btnColorControl.value || '#000000',
							),
						}}
					/>
					<div className="flex items-center gap-x-1 absolute right-2 top-1/2 -translate-y-1/2">
						<Button
							type="button"
							variant={null}
							id={`btn-color-presets-toggle`}
							onClick={() => setBtnColorPresetsOpen(!btnColorPresetsOpen)}
							className="p-1 !bg-transparent !border-none !outline-none"
						>
							<PaintBoardIcon
								className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
								color={getContrastingTextColor(
									btnColorControl.value || '#000000',
								)}
							/>
						</Button>
						<Button
							type="button"
							variant={null}
							id={`btn-color-pallete-toggle`}
							onClick={() => setBtnColorPalleteOpen(!btnColorPalleteOpen)}
							className="p-1 !bg-transparent !border-none !outline-none"
						>
							<ColorPickerIcon
								className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
								color={getContrastingTextColor(
									btnColorControl.value || '#000000',
								)}
							/>
						</Button>
					</div>
					<ScrollArea
						id={`btn-color-presets`}
						className={`!absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2]
                       w-[150px] max-h-[200px] overflow-y-auto h-fit flex flex-col bg-white rounded-lg border border-secondary
                       ${btnColorPresetsOpen ? '' : 'opacity-0 pointer-events-none touch-none'}`}
					>
						{presetColors.map(color => {
							const selected = textColorControl.value === color
							return (
								<button
									key={`bg-color-option-${color}`}
									type="button"
									className={`w-full flex items-center justify-around  p-2 border-secondary ${selected ? 'border' : ''}`}
									onClick={() => btnColorControl.change(color)}
								>
									<div
										className="w-[16px] h-auto aspect-square rounded-sm border border-secondary"
										style={{backgroundColor: color}}
									></div>
									{color}
								</button>
							)
						})}
					</ScrollArea>
					<HexColorPicker
						id={`btn-color-pallete`}
						color={btnColorControl.value}
						onChange={btnColorControl.change}
						className={`${btnColorPalleteOpen ? '' : 'opacity-0 pointer-events-none touch-none'}
                        !absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2]`}
					/>
				</div>
				<ErrorList errors={fields.btnColor.errors} />
			</div>

			<div className="mb-4">
				<label htmlFor={fields.textColor.id}>Text Color</label>
				<div className="relative w-fit h-fit">
					<Input
						{...getInputProps(fields.textColor, {type: 'text'})}
						id={fields.textColor.id}
						defaultValue={'#FFFF'}
						onChange={e => textColorControl.change(e.target.value)}
						className="border-secondary"
						style={{
							backgroundColor: textColorControl.value || '#000000',
							color: getContrastingTextColor(
								textColorControl.value || '#000000',
							),
						}}
					/>
					<div className="flex items-center gap-x-1 absolute right-2 top-1/2 -translate-y-1/2">
						<Button
							type="button"
							variant={null}
							id={`text-color-presets-toggle`}
							onClick={() => setTextColorPresetsOpen(!textColorPresetsOpen)}
							className="p-1 !bg-transparent !border-none !outline-none"
						>
							<PaintBoardIcon
								className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
								color={getContrastingTextColor(
									textColorControl.value || '#000000',
								)}
							/>
						</Button>
						<Button
							type="button"
							variant={null}
							id={`text-color-pallete-toggle`}
							onClick={() => setTextColorPalleteOpen(!textColorPalleteOpen)}
							className="p-1 !bg-transparent !border-none !outline-none"
						>
							<ColorPickerIcon
								className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
								color={getContrastingTextColor(
									textColorControl.value || '#000000',
								)}
							/>
						</Button>
					</div>
					<ScrollArea
						id={`text-color-presets`}
						className={`!absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2]
                       w-[150px] max-h-[200px] overflow-y-auto h-fit flex flex-col bg-white rounded-lg border border-secondary
                       ${textColorPresetsOpen ? '' : 'opacity-0 pointer-events-none touch-none'}`}
					>
						{presetColors.map(color => {
							const selected = textColorControl.value === color
							return (
								<button
									key={`bg-color-option-${color}`}
									type="button"
									className={`w-full flex items-center justify-around  p-2 border-secondary ${selected ? 'border' : ''}`}
									onClick={() => textColorControl.change(color)}
								>
									<div
										className="w-[16px] h-auto aspect-square rounded-sm border border-secondary"
										style={{backgroundColor: color}}
									></div>
									{color}
								</button>
							)
						})}
					</ScrollArea>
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
						className="border-secondary"
						style={{
							backgroundColor: bgColorControl.value || '#000000',
							color: getContrastingTextColor(bgColorControl.value || '#000000'),
						}}
					/>
					<div className="flex items-center gap-x-1 absolute right-2 top-1/2 -translate-y-1/2">
						<Button
							type="button"
							variant={null}
							id={`bg-color-presets-toggle`}
							onClick={() => setBgColorPresetsOpen(!bgColorPresetsOpen)}
							className="p-1 !bg-transparent !border-none !outline-none"
						>
							<PaintBoardIcon
								className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
								color={getContrastingTextColor(
									bgColorControl.value || '#000000',
								)}
							/>
						</Button>
						<Button
							type="button"
							variant={null}
							id={`bg-color-pallete-toggle`}
							onClick={() => setBgColorPalleteOpen(!bgColorPalleteOpen)}
							className="p-1 !bg-transparent !border-none !outline-none"
						>
							<ColorPickerIcon
								className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
								color={getContrastingTextColor(
									bgColorControl.value || '#000000',
								)}
							/>
						</Button>
					</div>
					<ScrollArea
						id={`bg-color-presets`}
						className={`!absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2]
                       w-[150px] max-h-[200px] overflow-y-auto h-fit flex flex-col bg-white rounded-lg border border-secondary
                       ${bgColorPresetsOpen ? '' : 'opacity-0 pointer-events-none touch-none'}`}
					>
						{presetColors.map(color => {
							const selected = bgColorControl.value === color
							return (
								<button
									key={`bg-color-option-${color}`}
									type="button"
									className={`w-full flex items-center justify-around  p-2 border-secondary ${selected ? 'border' : ''}`}
									onClick={() => bgColorControl.change(color)}
								>
									<div
										className="w-[16px] h-auto aspect-square rounded-sm border border-secondary"
										style={{backgroundColor: color}}
									></div>
									{color}
								</button>
							)
						})}
					</ScrollArea>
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
				<Popover
					open={fontFamilyPopoverOpen}
					onOpenChange={setFontFamilyPopoverOpen}
				>
					<Label>Font</Label>
					<PopoverTrigger
						className={cn(
							'w-full flex items-center justify-between h-9 rounded-md border border-input bg-white/50 px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-400 focus:!border-input focus:!outline-none focus:!ring-1 focus:!ring-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 mt-2',
							{'!text-gray-400': false},
						)}
					>
						{fontFamilyControl.value ? `${fontFamilyControl.value}` : 'Default'}
						<UnfoldMoreIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
					</PopoverTrigger>
					<div className={cn('min-h-[32px] px-4 pb-3 pt-1')}>
						<ErrorList
							id={fields.fontFamily.id}
							errors={fields.fontFamily.errors}
						/>
					</div>
					<PopoverContent className="w-[var(--radix-popover-trigger-width)] max-w-full">
						<Command shouldFilter={false}>
							<CommandInput
								placeholder="Search for a font"
								onValueChange={onFontSearchChange}
							/>
							<CommandList className="w-full">
								{!fontFetcher.data?.results ? (
									<CommandEmpty>No results found.</CommandEmpty>
								) : (
									''
								)}
								<CommandGroup>
									{fontFetcher.data?.results ? (
										<>
											{fontFetcher.data?.results?.map(result => (
												<CommandItem
													key={result}
													value={result}
													onSelect={() => fontFamilyControl.change(result)}
												>
													<Tick02Icon
														className={cn(
															'mr-2 h-4 w-4',
															fontFamilyControl.value === result
																? 'opacity-100'
																: 'opacity-0',
														)}
													/>
													{result}
												</CommandItem>
											))}
											{fontFetcher.data?.extra > 0 ? (
												<p className="w-full py-3 px-2 text-black/40 text-center font-semibold border-2 border-black/20 rounded mb-2">
													+ {fontFetcher.data?.extra} more
												</p>
											) : (
												''
											)}
										</>
									) : (
										<>
											<p className="w-full py-3 px-2 text-black/40 text-center font-semibold border-2 border-black/20 rounded mb-2">
												Or choose from our recommended
											</p>
											{presetFonts.map(font => (
												<CommandItem
													key={font}
													value={font}
													onSelect={() => fontFamilyControl.change(font)}
												>
													<Tick02Icon
														className={cn(
															'mr-2 h-4 w-4',
															fontFamilyControl.value === font
																? 'opacity-100'
																: 'opacity-0',
														)}
													/>
													{font}
												</CommandItem>
											))}
										</>
									)}
								</CommandGroup>
							</CommandList>
						</Command>
					</PopoverContent>
				</Popover>
			</div>

			<div className="flex flex-col mb-4">
				<label htmlFor={fields.fontSize.id}>Text Size</label>
				<div className="flex flex-col gap-y-2">
					{fontSizes.map(size => {
						const selected = fontSizeControl.value === size.value
						return (
							<Button
								key={`font-size-group-${size.name}`}
								type="button"
								onClick={() => fontSizeControl.change(size.value)}
								variant={selected ? 'outline' : 'ghost'}
								className={`flex items-center gap-x-6 bg-white border rounded-md p-2 h-fit
                  ${selected ? 'border-primary' : 'border-secondary'}`}
								style={{
									fontFamily: fontFamilyControl.value,
									fontSize: size.value,
								}}
							>
								{size.name}
							</Button>
						)
					})}
				</div>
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
