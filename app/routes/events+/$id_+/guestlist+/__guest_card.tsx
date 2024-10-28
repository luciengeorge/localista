import {
	CheckmarkCircle01Icon,
	Logout01Icon,
	UserQuestion02Icon,
} from '@hugeicons/react'
import placeholderImage from '~/assets/images/avatar-instagram.webp'
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from '~/components/ui/tooltip'
import {cn} from '~/utils/misc'
import {type GuestType} from '.'

export function GuestCard({
	guest,
	focus,
	showIcons,
}: {
	guest: GuestType
	focus: () => void
	showIcons: boolean
}) {
	return (
		<button
			key={`guest-${guest.id}`}
			onClick={focus}
			className="w-full h-fit bg-white/50 border border-gray-400 shadow rounded p-2 px-4 hover:opacity-75 transition-opacity
             flex items-start gap-x-2"
		>
			<img
				src={guest.contact.image?.variants[0]?.url ?? placeholderImage}
				alt={`${guest.contact.firstName} ${guest.contact.lastName} profile`}
				className="w-[36px] h-auto aspect-square rounded-full border border-gray-500"
			/>
			<div className="flex items-center gap-x-2 w-full">
				<p className="text-sm w-fit">
					{`${guest.contact.firstName} ${guest.contact.lastName}`}
				</p>
				<div className={cn(showIcons ? 'flex' : 'hidden', 'gap-x-1')}>
					{guest.pending ? (
						<TooltipProvider>
							<Tooltip>
								<TooltipTrigger asChild>
									<UserQuestion02Icon className="w-[18px] h-auto aspect-square text-primary" />
								</TooltipTrigger>
								<TooltipContent className="shadow">Pending</TooltipContent>
							</Tooltip>
						</TooltipProvider>
					) : null}
					{guest.checkedIn ? (
						<TooltipProvider>
							<Tooltip>
								<TooltipTrigger asChild>
									<CheckmarkCircle01Icon className="w-[18px] h-auto aspect-square text-primary" />
								</TooltipTrigger>
								<TooltipContent className="shadow">Checked-In</TooltipContent>
							</Tooltip>
						</TooltipProvider>
					) : null}
					{guest.checkedOut ? (
						<TooltipProvider>
							<Tooltip>
								<TooltipTrigger asChild>
									<Logout01Icon className="w-[18px] h-auto aspect-square text-primary" />
								</TooltipTrigger>
								<TooltipContent className="shadow">Checked-Out</TooltipContent>
							</Tooltip>
						</TooltipProvider>
					) : null}
				</div>
			</div>
		</button>
	)
}
