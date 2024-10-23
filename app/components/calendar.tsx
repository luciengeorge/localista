import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {cn} from '~/utils/misc'

interface CalendarProps extends React.HTMLAttributes<HTMLDivElement> {
	date: Date | string
	tz: string
	size?: 'sm' | 'md' | 'lg'
	color?: string
}

export function Calendar({
	date,
	tz,
	size = 'md',
	color,
	className,
	...props
}: CalendarProps) {
	const parsedDate = toZonedTime(date, tz)
	return (
		<div
			className={cn(
				'size-11 rounded-lg border border-primary flex flex-col',
				{
					'size-9': size === 'sm',
					'size-11': size === 'md',
					'size-14': size === 'lg',
				},
				className,
			)}
			style={color ? {borderColor: color} : {}}
			{...props}
		>
			<div
				className="w-full bg-primary rounded-t-md flex items-center justify-center"
				style={color ? {backgroundColor: color} : {}}
			>
				<span
					className={cn('font-semibold text-white', {
						'!text-xs': size === 'sm' || size === 'md',
						'!text-md': size === 'lg',
					})}
				>
					{format(parsedDate, 'MMM').toUpperCase()}
				</span>
			</div>
			<div className="flex items-center justify-center grow bg-white/50 rounded-b-lg">
				<span
					className={cn('text-primary font-semibold', {
						'!text-xs': size === 'sm',
						'!text-base': size === 'md',
						'!text-lg': size === 'lg',
					})}
					style={color ? {color: color} : {}}
				>
					{parsedDate.getDate()}
				</span>
			</div>
		</div>
	)
}
