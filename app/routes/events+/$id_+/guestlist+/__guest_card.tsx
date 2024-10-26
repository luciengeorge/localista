import {
	Logout01Icon,
	UserCheck02Icon,
	UserQuestion01Icon,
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
}: {
	guest: GuestType
	focus: () => void
}) {
	return (
		<button
			key={`guest-${guest.id}`}
			onClick={focus}
			className="w-full h-fit bg-white shadow rounded-lg p-2 px-4 hover:opacity-75 transition-opacity
             flex items-start gap-x-2"
		>
			<img
				src={guest.contact.image?.variants[0]?.url ?? placeholderImage}
				alt={`${guest.contact.firstName} ${guest.contact.lastName} profile`}
				className="w-[26px] h-auto aspect-square rounded-full border border-gray-500"
			/>
			<div className="flex items-center gap-x-2 w-full">
				<p className="text-sm w-fit">
					{`${guest.contact.firstName} ${guest.contact.lastName}`}
				</p>
				<div className="flex gap-x-1">
					{guest.pending ? (
						<TooltipProvider>
							<Tooltip>
								<TooltipTrigger asChild>
									<UserQuestion01Icon className="w-[12px] h-auto aspect-square text-primary" />
								</TooltipTrigger>
								<TooltipContent className="shadow">Pending</TooltipContent>
							</Tooltip>
						</TooltipProvider>
					) : null}
					{guest.checkedIn ? (
						<TooltipProvider>
							<Tooltip>
								<TooltipTrigger asChild>
									<UserCheck02Icon className="w-[12px] h-auto aspect-square text-primary" />
								</TooltipTrigger>
								<TooltipContent className="shadow">Checked-In</TooltipContent>
							</Tooltip>
						</TooltipProvider>
					) : null}
					{guest.checkedOut ? (
						<TooltipProvider>
							<Tooltip>
								<TooltipTrigger asChild>
									<Logout01Icon className="w-[12px] h-auto aspect-square text-primary" />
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
