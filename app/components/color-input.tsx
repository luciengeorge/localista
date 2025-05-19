import {Input} from '@/components/ui/input'
import {ScrollArea} from '@/components/ui/scroll-area'
import {useCssSafeId} from '@/hooks/use-css-safe-id'
import {HEX_COLOR_REGEXP, isHighLuminance} from '@/utils/misc/colors'
import {cn} from '@/utils/misc/misc'
import {ColorPickerIcon, PaintBoardIcon} from '@hugeicons/react'
import type React from 'react'
import {useCallback, useEffect, useState} from 'react'
import {HexAlphaColorPicker} from 'react-colorful'
import HintTooltip from './ui/hint-tooltip'

interface Props {
	value: string
	onValueChange: (newValue: string) => void
	colorSuggestions?: string[]
	inputProps?: React.InputHTMLAttributes<HTMLInputElement>
	defaultColor?: string
}

export default function ColorInput({
	value,
	onValueChange,
	colorSuggestions,
	inputProps,
	defaultColor = '#000000',
}: Props) {
	const fallbackId = useCssSafeId()
	const id = inputProps?.id ?? fallbackId
	const [colorValid, setColorValid] = useState(true)
	const [colorPickerOpen, setColorPickerOpen] = useState(false)
	const [colorPalleteOpen, setColorPalleteOpen] = useState(false)

	const closePalleteOnOutsideClick = useCallback(
		(e: MouseEvent) => {
			if (e.target) {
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
		[id],
	)

	const closePickerOnOutsideClick = useCallback(
		(e: MouseEvent) => {
			if (e.target) {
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
		[id],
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

	return (
		<div className="relative w-fit h-fit min-w-[150px] flex-shrink flex-grow">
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
			<div className="flex items-center gap-x-1 absolute right-2 top-1/2 -translate-y-1/2">
				{!colorValid ? (
					<HintTooltip text="Invalid color value" variant="destructive" />
				) : null}
				{colorSuggestions ? (
					<button
						type="button"
						id={`${id}-color-pallete-toggle`}
						onClick={() => setColorPalleteOpen(!colorPalleteOpen)}
						className="p-1 !bg-transparent !border-none !outline-none"
					>
						<span className="sr-only">Toggle Color Preset List</span>
						<PaintBoardIcon
							className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
							color={isHighLuminance(value) ? '#000000' : '#FFFFFF'}
						/>
					</button>
				) : null}
				<button
					type="button"
					id={`${id}-color-picker-toggle`}
					onClick={() => setColorPickerOpen(!colorPickerOpen)}
					className="p-1 !bg-transparent !border-none !outline-none"
				>
					<span className="sr-only">Toggle Color Picker</span>
					<ColorPickerIcon
						className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
						color={isHighLuminance(value) ? '#000000' : '#FFFFFF'}
					/>
				</button>
			</div>
			{colorSuggestions ? (
				<ScrollArea
					id={`${id}-color-pallete`}
					className={cn(
						'!absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2] w-[125px] h-[200px] overflow-y-auto flex flex-col bg-white rounded-lg border border-secondary-200',
						{
							'opacity-0 pointer-events-none touch-none': !colorPalleteOpen,
						},
					)}
				>
					{colorSuggestions.map(color => (
						<button
							key={`bg-color-option-${color}`}
							type="button"
							className={cn(
								'select-none w-full flex items-center justify-between px-4 p-2 border-secondary-200 transition-colors',
								value === color ? 'bg-primary-200' : 'hover:bg-gray-200',
							)}
							onClick={() => handleColorChange(color)}
						>
							<div
								className="w-[20px] h-auto aspect-square rounded-sm border border-secondary-200"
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
					'!absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2]',
					{
						'opacity-0 pointer-events-none touch-none': !colorPickerOpen,
					},
				)}
			/>
		</div>
	)
}
