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
			className="w-full h-fit bg-white/50 border border-gray-500 shadow rounded-lg p-4 hover:opacity-75 transition-opacity
             flex items-center gap-x-2"
		>
			<div className="relative w-[50px] h-auto aspect-square">
				<img
					src={guest.contact.image?.variants[0]?.url ?? placeholderImage}
					alt={`${guest.contact.firstName} ${guest.contact.lastName} profile`}
					className="w-full h-full rounded-full border shadow border-gray-500"
				/>
				<div className="bg-white border border-gray-500 p-1 rounded-full absolute bottom-2 left-2 -translate-x-1/2 translate-y-1/2">
					{guest.pending ? (
						<TooltipProvider>
							<Tooltip>
								<TooltipTrigger asChild>
									<UserQuestion02Icon className="w-[16px] h-auto aspect-square text-primary" />
								</TooltipTrigger>
								<TooltipContent className="shadow">Pending</TooltipContent>
							</Tooltip>
						</TooltipProvider>
					) : null}
					{guest.checkedIn ? (
						<TooltipProvider>
							<Tooltip>
								<TooltipTrigger asChild>
									<CheckmarkCircle01Icon className="w-[16px] h-auto aspect-square text-primary" />
								</TooltipTrigger>
								<TooltipContent className="shadow">Checked-In</TooltipContent>
							</Tooltip>
						</TooltipProvider>
					) : null}
					{guest.checkedOut ? (
						<TooltipProvider>
							<Tooltip>
								<TooltipTrigger asChild>
									<Logout01Icon className="w-[16px] h-auto aspect-square text-primary" />
								</TooltipTrigger>
								<TooltipContent className="shadow">Checked-Out</TooltipContent>
							</Tooltip>
						</TooltipProvider>
					) : null}
				</div>
			</div>
			<p className="text-lg">{`${guest.contact.firstName} ${guest.contact.lastName}`}</p>
		</button>
	)
}
