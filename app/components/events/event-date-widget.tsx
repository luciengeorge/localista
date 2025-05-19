import {getAbbreviation} from '@/utils/date-time/date-time'
import {lightenHexColor} from '@/utils/misc/colors'
import {cn} from '@/utils/misc/misc'
import {ArrowDown01Icon} from '@hugeicons/react'
import {format, isEqual, startOfDay} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {Calendar} from '../calendar'
import {buttonVariants} from '../ui/button'

interface EventDateWidgetProps {
	startDate: Date
	endDate: Date
	timezone: string
	color?: string
	bgColor?: string
	asDropdown?: boolean
}

export default function EventDateWidget({
	startDate: startDateRaw,
	endDate: endDateRaw,
	timezone,
	color,
	bgColor,
	asDropdown = false,
}: EventDateWidgetProps) {
	const startDate = toZonedTime(startDateRaw, timezone)
	const endDate = toZonedTime(endDateRaw, timezone)
	const beginningStartDate = startOfDay(startDate)
	const beginningEndDate = startOfDay(endDate)
	const sameDay = isEqual(beginningStartDate, beginningEndDate)
	const formattedStartDate = format(startDate, 'iiii, MMM do')
	const formattedEndDate = format(endDate, 'MMM do')
	const formattedStartTime = format(startDate, 'h:mm a')
	const formattedEndTime = format(endDate, 'h:mm a')

	return (
		<div
			className={cn(
				buttonVariants({variant: 'ghost'}),
				'flex items-center w-max gap-3 h-auto px-0',
				{'hover:bg-transparent hover:opacity-85': bgColor},
			)}
		>
			<Calendar
				date={startDate}
				tz={timezone}
				color={color}
				bgColor={bgColor}
				className="shrink-0"
			/>
			<div className="flex flex-col justify-start">
				{sameDay ? (
					<>
						<p
							className="text-base font-heading uppercase font-semibold text-left"
							style={{color: color ?? ''}}
							suppressHydrationWarning
						>
							{formattedStartDate}
						</p>
						<div className="flex items-center gap-1">
							<p
								className="text-sm text-muted-foreground font-heading uppercase font-semibold text-left"
								style={{color: color ? lightenHexColor(color, 30) : ''}}
								suppressHydrationWarning
							>{`${formattedStartTime} - ${formattedEndTime} ${getAbbreviation(timezone)}`}</p>
							{asDropdown ? (
								<ArrowDown01Icon
									className="size-4 text-muted-foreground"
									stroke="standard"
									variant="solid"
									style={{color: color ? lightenHexColor(color, 30) : ''}}
									suppressHydrationWarning
								/>
							) : null}
						</div>
					</>
				) : (
					<>
						<p
							className="text-base font-heading uppercase font-semibold text-left"
							style={{color: color ?? ''}}
							suppressHydrationWarning
						>
							{formattedStartDate}
						</p>
						<div className="flex items-center gap-1">
							<p
								className="text-sm text-muted-foreground font-heading uppercase font-semibold text-left"
								style={{color: color ? lightenHexColor(color, 10) : ''}}
								suppressHydrationWarning
							>{`${formattedStartTime} - ${formattedEndDate}, ${formattedEndTime} ${getAbbreviation(timezone)}`}</p>
							{asDropdown ? (
								<ArrowDown01Icon
									className="size-4 text-muted-foreground"
									stroke="standard"
									variant="solid"
									style={{color: color ? lightenHexColor(color, 10) : ''}}
									suppressHydrationWarning
								/>
							) : null}
						</div>
					</>
				)}
			</div>
		</div>
	)
}
