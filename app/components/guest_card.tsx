import {
	CheckmarkCircle01Icon,
	Logout01Icon,
	UserQuestion02Icon,
} from '@hugeicons/react'
import {useSearchParams} from '@remix-run/react'
import placeholderImage from '~/assets/images/avatar-instagram.webp'
import {Card} from '~/components/ui/card'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from '~/components/ui/tooltip'
import {cn} from '~/utils/misc'
import {type GuestType} from '../routes/events+/$id_+/guestlist+/route'

export function GuestCard({
	guest,
	showIcons,
}: {
	guest: GuestType
	showIcons: boolean
}) {
	const [, setSearchParams] = useSearchParams()

	return (
		<Card
			key={`guest-${guest.id}`}
			onClick={() => {
				setSearchParams(prev => {
					prev.set('guestId', guest.id)
					return prev
				})
			}}
			className="flex items-center gap-x-2 p-3 cursor-pointer hover:opacity-85 transition-opacity"
		>
			<div className="relative w-[44px] h-auto aspect-square">
				<img
					src={guest.contact.image?.variants[0]?.url ?? placeholderImage}
					alt={`${guest.contact.firstName} ${guest.contact.lastName} profile`}
					loading="lazy"
					className="w-full h-full rounded-full border shadow border-gray-500"
				/>
				<div
					className={cn(
						'bg-white border border-gray-500 p-1 rounded-full absolute bottom-2 left-2 -translate-x-1/2 translate-y-1/2',
						showIcons ? '' : 'hidden',
					)}
				>
					{guest.pending ? (
						<TooltipProvider>
							<Tooltip>
								<TooltipTrigger asChild>
									<UserQuestion02Icon className="w-4 h-auto aspect-square text-primary" />
								</TooltipTrigger>
								<TooltipContent className="shadow">Pending</TooltipContent>
							</Tooltip>
						</TooltipProvider>
					) : null}
					{/* // ? dont show 'checked in' icon on guests thare are checked in again after being checked out */}
					{guest.checkedIn ? (
						<TooltipProvider>
							<Tooltip>
								<TooltipTrigger asChild>
									<CheckmarkCircle01Icon className="w-4 h-auto aspect-square text-primary" />
								</TooltipTrigger>
								<TooltipContent className="shadow">Checked-In</TooltipContent>
							</Tooltip>
						</TooltipProvider>
					) : null}
					{guest.checkedOut && !guest.checkedIn ? (
						<TooltipProvider>
							<Tooltip>
								<TooltipTrigger asChild>
									<Logout01Icon className="w-4 h-auto aspect-square text-primary" />
								</TooltipTrigger>
								<TooltipContent className="shadow">Checked-Out</TooltipContent>
							</Tooltip>
						</TooltipProvider>
					) : null}
				</div>
			</div>
			<p className="text-lg">{`${guest.contact.firstName} ${guest.contact.lastName}`}</p>
		</Card>
	)
}
