import {Input} from '@/components/ui/input'
import {ScrollArea} from '@/components/ui/scroll-area'
import {useCssSafeId} from '@/hooks/use-css-safe-id'
import {HEX_COLOR_REGEXP, isHighLuminance} from '@/utils/misc/colors'
import {cn} from '@/utils/misc/misc'
import {ColorPickerIcon, PaintBoardIcon} from '@hugeicons/react'
import type React from 'react'
import {useCallback, useEffect, useState} from 'react'
import {HexAlphaColorPicker} from 'react-colorful'
import {Button} from './ui/button'
import HintTooltip from './ui/hint-tooltip'
import {
	ResponsiveDialog,
	ResponsiveDialogContent,
	ResponsiveDialogHeader,
	ResponsiveDialogTitle,
	ResponsiveDialogTrigger,
} from './ui/responsive-dialog'

interface Props {
	value: string
	context?: string
	onValueChange: (newValue: string) => void
	rounded?: boolean
	colorSuggestions?: string[]
	inputProps?: React.InputHTMLAttributes<HTMLInputElement>
	defaultColor?: string
}

export default function ColorInput({
	value,
	rounded = false,
	context,
	onValueChange,
	colorSuggestions,
	inputProps,
	defaultColor = '#000000',
}: Props) {
	const fallbackId = useCssSafeId()
	const id = inputProps?.id ?? fallbackId
	const [dialogOpen, setDialogOpen] = useState(false)
	const [colorValid, setColorValid] = useState(true)
	const [colorPickerOpen, setColorPickerOpen] = useState(false)
	const [colorPalleteOpen, setColorPalleteOpen] = useState(false)

	const closePalleteOnOutsideClick = useCallback(
		(e: MouseEvent) => {
			if (e.target && !rounded) {
				const target = e.target as HTMLElement
				if (
					target.id !== `${id}-color-pallete` &&
					target.id !== `${id}-color-pallete-toggle` &&
					!target.closest(`#${id}-color-pallete`)
				) {
					setColorPalleteOpen(false)
				}
			}
		},
		[id, rounded],
	)

	const closePickerOnOutsideClick = useCallback(
		(e: MouseEvent) => {
			if (e.target && !rounded) {
				const target = e.target as HTMLElement
				if (
					target.id !== `${id}-color-picker` &&
					target.id !== `${id}-color-picker-toggle` &&
					!target.closest(`#${id}-color-picker`)
				) {
					setColorPickerOpen(false)
				}
			}
		},
		[id, rounded],
	)

	useEffect(() => {
		document.body.classList.add('!pointer-events-auto')

		const callbacks = [closePalleteOnOutsideClick, closePickerOnOutsideClick]

		callbacks.forEach(callback => {
			document.addEventListener('click', callback)
		})

		return () => {
			callbacks.forEach(callback => {
				document.removeEventListener('click', callback)
			})
		}
	}, [closePalleteOnOutsideClick, closePickerOnOutsideClick])

	function handleColorChange(color: string) {
		const colorValid = HEX_COLOR_REGEXP.test(color)
		setColorValid(colorValid)
		const safeColor = colorValid ? color : defaultColor
		onValueChange(safeColor)
	}

	return rounded ? (
		<ResponsiveDialog open={dialogOpen} onOpenChange={setDialogOpen}>
			<ResponsiveDialogTrigger asChild>
				<Button
					id={id}
					type="button"
					variant="unset"
					size="icon-xl"
					className={cn(
						'!flex-shrink-0 rounded-full border-2 transition-colors',
						!colorValid && 'border-red-500',
					)}
					style={{
						backgroundColor: value,
					}}
					aria-label={`Color picker, current color: ${value}`}
				>
					<span className="sr-only">Open color picker</span>
				</Button>
			</ResponsiveDialogTrigger>

			<ResponsiveDialogContent className="sm:max-w-md">
				<ResponsiveDialogHeader>
					<ResponsiveDialogTitle>
						Choose {context ? `${context} ` : ''}Color
					</ResponsiveDialogTitle>
				</ResponsiveDialogHeader>

				<div className="flex flex-col items-center space-y-4">
					<HexAlphaColorPicker
						color={value}
						onChange={handleColorChange}
						className="!w-full"
					/>
					<div className="relative w-full">
						<Input
							{...inputProps}
							id={id}
							onChange={e => handleColorChange(e.target.value)}
							className="w-full border-secondary-200 text-lg font-medium"
							style={{
								backgroundColor: value || '#000000',
								color: isHighLuminance(value) ? '#000000' : '#FFFFFF',
							}}
						/>
						<div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-x-1">
							{!colorValid ? (
								<HintTooltip text="Invalid color value" variant="destructive" />
							) : null}
							{colorSuggestions ? (
								<Button
									type="button"
									variant="unset"
									size="icon-sm"
									id={`${id}-color-pallete-toggle`}
									onClick={() => setColorPalleteOpen(!colorPalleteOpen)}
									className="border-none bg-transparent"
									style={{
										color: isHighLuminance(value) ? '#000000' : '#FFFFFF',
									}}
								>
									<span className="sr-only">Toggle Color Preset List</span>
									<PaintBoardIcon className="pointer-events-none size-6 touch-none" />
								</Button>
							) : null}
						</div>
					</div>
					{colorSuggestions ? (
						<ScrollArea
							id={`${id}-color-pallete`}
							className={cn(
								'mt-2 flex h-[200px] w-full flex-col overflow-y-auto rounded-lg border border-secondary-200 bg-white transition-all',
								{
									'pointer-events-none !mt-0 !h-0 touch-none opacity-0':
										!colorPalleteOpen,
								},
							)}
						>
							{colorSuggestions.map(color => (
								<button
									key={`bg-color-option-${color}`}
									type="button"
									className={cn(
										'flex w-full select-none items-center justify-between border-secondary-200 p-2 px-4 transition-colors',
										value === color ? 'bg-primary-200' : 'hover:bg-gray-200',
									)}
									onClick={() => {
										handleColorChange(color)
										setColorPalleteOpen(false)
									}}
								>
									<div
										className="aspect-square h-auto w-[20px] rounded-sm border border-secondary-200"
										style={{backgroundColor: color}}
									/>
									{color}
								</button>
							))}
						</ScrollArea>
					) : null}
				</div>
			</ResponsiveDialogContent>
		</ResponsiveDialog>
	) : (
		<div className="relative h-fit w-fit min-w-[100px] flex-shrink flex-grow">
			<Input
				{...inputProps}
				id={id}
				onChange={e => handleColorChange(e.target.value)}
				className="border-secondary-200"
				style={{
					backgroundColor: value || '#000000',
					color: isHighLuminance(value) ? '#000000' : '#FFFFFF',
				}}
			/>
			<div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-x-1">
				{!colorValid ? (
					<HintTooltip text="Invalid color value" variant="destructive" />
				) : null}
				{colorSuggestions ? (
					<button
						type="button"
						id={`${id}-color-pallete-toggle`}
						onClick={() => setColorPalleteOpen(!colorPalleteOpen)}
						className="!border-none !bg-transparent p-1 !outline-none"
					>
						<span className="sr-only">Toggle Color Preset List</span>
						<PaintBoardIcon
							className="pointer-events-none aspect-square h-auto w-[14px] touch-none"
							color={isHighLuminance(value) ? '#000000' : '#FFFFFF'}
						/>
					</button>
				) : null}
				<button
					type="button"
					id={`${id}-color-picker-toggle`}
					onClick={() => setColorPickerOpen(!colorPickerOpen)}
					className="!border-none !bg-transparent p-1 !outline-none"
				>
					<span className="sr-only">Toggle Color Picker</span>
					<ColorPickerIcon
						className="pointer-events-none aspect-square h-auto w-[14px] touch-none"
						color={isHighLuminance(value) ? '#000000' : '#FFFFFF'}
					/>
				</button>
			</div>
			{colorSuggestions ? (
				<ScrollArea
					id={`${id}-color-pallete`}
					className={cn(
						'!absolute bottom-0 right-0 z-[2] flex h-[200px] w-[125px] translate-y-[calc(100%+8px)] flex-col overflow-y-auto rounded-lg border border-secondary-200 bg-white',
						{
							'pointer-events-none touch-none opacity-0': !colorPalleteOpen,
						},
					)}
				>
					{colorSuggestions.map(color => (
						<button
							key={`bg-color-option-${color}`}
							type="button"
							className={cn(
								'flex w-full select-none items-center justify-between border-secondary-200 p-2 px-4 transition-colors',
								value === color ? 'bg-primary-200' : 'hover:bg-gray-200',
							)}
							onClick={() => {
								handleColorChange(color)
								setColorPalleteOpen(false)
							}}
						>
							<div
								className="aspect-square h-auto w-[20px] rounded-sm border border-secondary-200"
								style={{backgroundColor: color}}
							/>
							{color}
						</button>
					))}
				</ScrollArea>
			) : null}
			<HexAlphaColorPicker
				id={`${id}-color-picker`}
				color={value}
				onChange={handleColorChange}
				className={cn(
					'!absolute bottom-0 right-0 z-[2] translate-y-[calc(100%+8px)]',
					{
						'pointer-events-none touch-none opacity-0': !colorPickerOpen,
					},
				)}
			/>
		</div>
	)
}
