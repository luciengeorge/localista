import {ColorPickerIcon, PaintBoardIcon} from '@hugeicons/react'
import {useCallback, useEffect, useState} from 'react'
import {HexColorPicker} from 'react-colorful'
import {Button} from '~/components/ui/button'
import {Input} from '~/components/ui/input'
import {ScrollArea} from '~/components/ui/scroll-area'
import {getContrastingTextColor} from '~/utils/colors'

interface Props {
	value: string
	onValueChange: (newValue: string) => void
	colorSuggestions?: string[]
	id?: string
	inputProps?: any
}

export default function ColorInput({
	id,
	value,
	onValueChange,
	colorSuggestions,
	inputProps,
}: Props) {
	const iid = id ?? `id-${Math.random().toString(16).slice(2)}`
	// * iid (Input ID), either provided or randomly generated

	const [colorPickerOpen, setColorPickerOpen] = useState<boolean>(false)
	const [colorPalleteOpen, setColorPalleteOpen] = useState<boolean>(false)

	const closePalleteOnOutsideClick = useCallback(
		(e: MouseEvent) => {
			if (e.target) {
				const target = e.target as HTMLElement
				if (
					target.id !== `${iid}-color-pallete` &&
					target.id !== `${iid}-color-pallete-toggle` &&
					!target.closest(`#${iid}-color-pallete`)
				) {
					setColorPalleteOpen(false)
				}
			}
		},
		[iid],
	)

	const closePickerOnOutsideClick = useCallback(
		(e: MouseEvent) => {
			if (e.target) {
				const target = e.target as HTMLElement
				if (
					target.id !== `${iid}-color-picker` &&
					target.id !== `${iid}-color-picker-toggle` &&
					!target.closest(`#${iid}-color-picker`)
				) {
					setColorPickerOpen(false)
				}
			}
		},
		[iid],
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

	return (
		<div className="relative w-fit h-fit min-w-[150px] flex-shrink flex-grow">
			<Input
				{...inputProps}
				id={iid}
				defaultValue={'#ea560c'}
				onChange={e => onValueChange(e.target.value)}
				className="border-secondary-200"
				style={{
					backgroundColor: value || '#000000',
					color: getContrastingTextColor(value || '#000000'),
				}}
			/>
			<div className="flex items-center gap-x-1 absolute right-2 top-1/2 -translate-y-1/2">
				{colorSuggestions ? (
					<Button
						type="button"
						variant={null}
						id={`${iid}-color-pallete-toggle`}
						onClick={() => setColorPalleteOpen(!colorPalleteOpen)}
						className="p-1 !bg-transparent !border-none !outline-none"
					>
						<PaintBoardIcon
							className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
							color={getContrastingTextColor(value || '#000000')}
						/>
					</Button>
				) : null}
				<Button
					type="button"
					variant={null}
					id={`${iid}-color-picker-toggle`}
					onClick={() => setColorPickerOpen(!colorPickerOpen)}
					className="p-1 !bg-transparent !border-none !outline-none"
				>
					<ColorPickerIcon
						className="w-[14px] h-auto aspect-square pointer-events-none touch-none"
						color={getContrastingTextColor(value || '#000000')}
					/>
				</Button>
			</div>
			{colorSuggestions ? (
				<ScrollArea
					id={`${iid}-color-pallete`}
					className={`!absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2]
                      w-[125px] max-h-[200px] overflow-y-auto h-fit flex flex-col bg-white rounded-lg border border-secondary-200
                      ${colorPalleteOpen ? '' : 'opacity-0 pointer-events-none touch-none'}`}
				>
					{colorSuggestions.map(color => {
						const selected = value === color
						return (
							<button
								key={`bg-color-option-${color}`}
								type="button"
								className={`select-none w-full flex items-center justify-between px-4 p-2 border-secondary-200
                            ${selected ? 'bg-primary-200' : 'hover:bg-gray-200'} transition-colors`}
								onClick={() => onValueChange(color)}
							>
								<div
									className="w-[20px] h-auto aspect-square rounded-sm border border-secondary-200"
									style={{backgroundColor: color}}
								></div>
								{color}
							</button>
						)
					})}
				</ScrollArea>
			) : null}
			<HexColorPicker
				id={`${iid}-color-picker`}
				color={value}
				onChange={onValueChange}
				className={`${colorPickerOpen ? '' : 'opacity-0 pointer-events-none touch-none'}
                    !absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2]`}
			/>
		</div>
	)
}
