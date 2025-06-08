import {shiftHexColor} from '@/utils/misc/colors'
import {cn} from '@/utils/misc/misc'
import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'

interface CalendarProps extends React.HTMLAttributes<HTMLDivElement> {
	date: Date | string
	tz: string
	size?: 'sm' | 'md' | 'lg'
	color?: string
	bgColor?: string
}

export function Calendar({
	date,
	tz,
	size = 'md',
	color,
	className,
	bgColor,
	...props
}: CalendarProps) {
	const parsedDate = toZonedTime(date, tz)
	return (
		<div
			className={cn(
				'flex size-11 flex-col rounded-lg border border-primary',
				{
					'size-9': size === 'sm',
					'size-11': size === 'md',
					'size-14': size === 'lg',
				},
				className,
			)}
			style={{borderColor: bgColor ? shiftHexColor(bgColor, 30) : ''}}
			suppressHydrationWarning
			{...props}
		>
			<div
				className="flex w-full items-center justify-center rounded-t-md bg-primary"
				style={{backgroundColor: bgColor ? shiftHexColor(bgColor, 30) : ''}}
				suppressHydrationWarning
			>
				<span
					className={cn('font-semibold text-white', {
						'!text-xs': size === 'sm' || size === 'md',
						'!text-md': size === 'lg',
					})}
					style={{color: color ?? ''}}
					suppressHydrationWarning
				>
					{format(parsedDate, 'MMM').toUpperCase()}
				</span>
			</div>
			<div
				className="flex grow items-center justify-center rounded-b-lg bg-accent"
				style={{backgroundColor: bgColor ? shiftHexColor(bgColor, 10) : ''}}
				suppressHydrationWarning
			>
				<span
					className={cn('font-semibold text-primary', {
						'!text-xs': size === 'sm',
						'!text-base': size === 'md',
						'!text-lg': size === 'lg',
					})}
					style={{color: color ?? ''}}
					suppressHydrationWarning
				>
					{parsedDate.getDate()}
				</span>
			</div>
		</div>
	)
}
