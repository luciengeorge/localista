import {cn} from '@/utils/misc/misc'
import {StarIcon} from '@hugeicons/react'
import {useState} from 'react'
import {Label} from './ui/label'

type RatingInputProps = React.InputHTMLAttributes<HTMLInputElement> & {
	value?: string | undefined
	onValueChange?: (value: string) => void
	label?: string
	inline?: boolean
	viewOnly?: boolean
}

export default function RatingInput({
	value: externalValue,
	onValueChange,
	label,
	inline,
	viewOnly,
	...props
}: RatingInputProps) {
	const [internalValue, setInternalValue] = useState<string | undefined>(
		externalValue ?? (props.defaultValue as string | undefined),
	)

	const currentValue = externalValue ?? internalValue
	const [hoveredValue, setHoveredValue] = useState<number | null>(null)

	const handleStarClick = (rating: number) => {
		setInternalValue(rating.toString())
		onValueChange?.(rating.toString())
	}

	return (
		<div
			className={cn('flex flex-col gap-y-4 px-2', {
				'mb-6': !inline && !viewOnly,
			})}
		>
			{!inline && !viewOnly ? (
				<Label htmlFor={props.name}>{label ?? 'Lead Score'}</Label>
			) : null}
			<div className="flex items-center gap-x-2">
				{[1, 2, 3, 4, 5].map(rating => (
					<button
						key={rating}
						disabled={viewOnly}
						type="button"
						onClick={() => handleStarClick(rating)}
						onMouseEnter={() => setHoveredValue(rating)}
						onMouseLeave={() => setHoveredValue(null)}
						className={cn('text-secondary hover:!text-secondary', {
							'opacity-25': !currentValue && !hoveredValue,
						})}
					>
						{rating <= parseInt(currentValue ?? '0') ? (
							<StarIcon
								className={cn(
									'fill-primary',
									inline || viewOnly ? 'size-5' : 'size-8 sm:size-6',
									{
										'fill-primary/50': hoveredValue && hoveredValue < rating,
									},
								)}
							/>
						) : (
							<StarIcon
								className={cn(
									'fill-none stroke-primary',
									inline || viewOnly ? 'size-5' : 'size-8 sm:size-6',
									{
										'fill-primary/50': hoveredValue && hoveredValue >= rating,
									},
								)}
							/>
						)}
					</button>
				))}
			</div>
			<p className="sr-only">Rating {currentValue}/5</p>
			<input {...props} type="hidden" value={currentValue} />
		</div>
	)
}
