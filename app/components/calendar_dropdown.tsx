import {ArrowDown01Icon} from '@hugeicons/react'
import {Link} from '@remix-run/react'
import {cn} from '~/utils/misc'
import {buttonVariants} from './ui/button'
import {Popover, PopoverContent, PopoverTrigger} from './ui/popover'

export function CalendarDropdown({
	calendarLinks,
}: {
	calendarLinks: {
		name: string
		to: string
		Icon: (props: React.SVGProps<SVGSVGElement>) => JSX.Element
	}[]
}) {
	return (
		<Popover>
			<PopoverTrigger
				className={cn(
					buttonVariants({variant: 'default'}),
					'w-max gap-3 flex-1 md:flex-none',
				)}
			>
				Add to Calendar <ArrowDown01Icon className="size-4" />
			</PopoverTrigger>
			<PopoverContent className="min-w-[180px]">
				{calendarLinks.map(({name, to, Icon}) => (
					<Link
						key={to}
						to={to}
						target="_blank"
						className={cn(
							buttonVariants({variant: 'link'}),
							'flex items-center gap-3 w-full text-left justify-start text-secondary-950 group hover:bg-secondary-100 transition-all',
						)}
						download={name === 'Apple'}
					>
						<Icon className="size-4 group-hover:fill-primary group-hover:scale-110 transition-all" />
						<span className="group-hover:text-primary transition-all">
							{name}
						</span>
					</Link>
				))}
			</PopoverContent>
		</Popover>
	)
}
