import {
	ArrowDown01Icon,
	UserAdd01Icon,
	UserEdit01Icon,
	UserMinus01Icon,
} from '@hugeicons/react'
import {Link} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {useCallback} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {DropdownGuestCrm} from '~/components/dropdown_guest_crm'
import {DropdownGuestCrmSub} from '~/components/dropdown_guest_crm_sub'
import {buttonVariants} from '~/components/ui/button'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useAsyncFetcher} from '~/hooks/use-async-fetcher'
import {useIsMobile} from '~/hooks/use-mobile'
import {type action as guestsAction} from '~/routes/api+/guests+/route'
import {serialize} from '~/routes/events+/$id+/guests'
import {cn} from '~/utils/misc'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from '../../ui/dropdown-menu'
import {
	Menubar,
	MenubarContent,
	MenubarItem,
	MenubarMenu,
	MenubarTrigger,
} from '../../ui/menubar'

export function GuestsBulkActions({
	waitlistEnabled,
	selectedGuestIds,
	clearSelectedGuestIds,
	eventId,
}: {
	waitlistEnabled: boolean
	selectedGuestIds: string[]
	clearSelectedGuestIds: () => void
	eventId: string
}) {
	const isMobile = useIsMobile()
	const fetcher = useAsyncFetcher<typeof guestsAction>()
	const csrfToken = useAuthenticityToken()
	const [tab] = useQueryState('tab')
	const [q] = useQueryState('q')

	const manageSelectedGuests = useCallback(
		async (intent: 'Approve' | 'Reject' | 'Going' | 'Not-Going' | 'Remove') => {
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			formData.append('eventId', eventId)
			formData.append('intent', intent)
			for (const id of selectedGuestIds) {
				formData.append('ids', id)
			}
			const data = await fetcher.submit(formData, {
				method: 'POST',
				action: '/api/guests',
			})
			if (data?.status === 'success') {
				clearSelectedGuestIds()
			}
		},
		[csrfToken, eventId, fetcher, selectedGuestIds, clearSelectedGuestIds],
	)

	const searchParams = new URLSearchParams({
		redirectTo: `/events/${eventId}/guests`,
	})
	const contactsPath = ['/contacts', searchParams.toString()].join('?')

	if (isMobile) {
		return (
			<DropdownMenu>
				<DropdownMenuTrigger className={buttonVariants({variant: 'default'})}>
					More
					<ArrowDown01Icon
						type="sharp"
						className="text-muted-foreground size-4"
					/>
				</DropdownMenuTrigger>
				<DropdownMenuContent>
					<DropdownMenuSub>
						<DropdownMenuSubTrigger>Add guests</DropdownMenuSubTrigger>
						<DropdownMenuSubContent>
							<DropdownMenuItem>
								<Link
									to={`/events/${eventId}/guests/new${serialize({tab, q})}`}
								>
									Add Manually
								</Link>
							</DropdownMenuItem>
							<DropdownMenuItem>
								<Link
									to={`/events/${eventId}/guests/new${serialize({tab, q, scan: true})}`}
								>
									Add from Scan
								</Link>
							</DropdownMenuItem>
							<DropdownMenuItem>
								<Link to={contactsPath}>Add from contacts</Link>
							</DropdownMenuItem>
							<DropdownMenuItem>
								<Link to={`/import?eventId=${eventId}`}>Add from CSV File</Link>
							</DropdownMenuItem>
						</DropdownMenuSubContent>
					</DropdownMenuSub>
					<DropdownMenuSeparator />

					<DropdownGuestCrm />
					<DropdownMenuSeparator />
					<DropdownMenuItem
						disabled={selectedGuestIds.length === 0 || fetcher.state !== 'idle'}
						className="disabled:opacity-50 disabled:cursor-not-allowed"
						asChild
					>
						<button
							type="button"
							onClick={() => manageSelectedGuests('Remove')}
						>
							<UserMinus01Icon className="size-4 mr-2" />
							<span>Remove guests</span>
						</button>
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		)
	}

	return (
		<div className="flex items-center sm:justify-center h-9">
			<Menubar>
				<MenubarMenu>
					<MenubarTrigger
						className="cursor-pointer"
						tooltipText={
							selectedGuestIds.length === 0
								? 'Select guests from list view to use these options'
								: undefined
						}
						asChild
					>
						<button
							type="button"
							className="flex items-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:!text-foreground"
							disabled={selectedGuestIds.length === 0}
						>
							<UserEdit01Icon className="size-4 mr-2" />{' '}
							<span>Manage guests</span>
						</button>
					</MenubarTrigger>

					<MenubarContent>
						<Tooltip>
							<TooltipTrigger className="w-full">
								<MenubarItem
									disabled={
										!waitlistEnabled ||
										selectedGuestIds.length === 0 ||
										fetcher.state !== 'idle'
									}
									className="cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
									asChild
								>
									<button
										type="button"
										onClick={() => manageSelectedGuests('Approve')}
									>
										Approve
									</button>
								</MenubarItem>
							</TooltipTrigger>
							<TooltipContent
								side="right"
								data-state={waitlistEnabled ? 'instant-open' : 'closed'}
							>
								Available for events with a waitlist
							</TooltipContent>
						</Tooltip>
						<Tooltip>
							<TooltipTrigger className="w-full">
								<MenubarItem
									className="cursor-pointer hover:text-destructive disabled:opacity-50 disabled:cursor-not-allowed"
									disabled={
										!waitlistEnabled ||
										selectedGuestIds.length === 0 ||
										fetcher.state !== 'idle'
									}
									asChild
								>
									<button
										type="button"
										onClick={() => manageSelectedGuests('Reject')}
										disabled={
											!waitlistEnabled ||
											selectedGuestIds.length === 0 ||
											fetcher.state !== 'idle'
										}
										className="w-full disabled:opacity-50 disabled:cursor-not-allowed"
									>
										Reject
									</button>
								</MenubarItem>
							</TooltipTrigger>
							<TooltipContent
								side="right"
								data-state={waitlistEnabled ? 'instant-open' : 'closed'}
							>
								Available for events with a waitlist
							</TooltipContent>
						</Tooltip>

						<MenubarItem
							disabled={
								selectedGuestIds.length === 0 || fetcher.state !== 'idle'
							}
							className="w-full cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
							asChild
						>
							<button
								type="button"
								onClick={() => manageSelectedGuests('Going')}
							>
								Mark as Going
							</button>
						</MenubarItem>
						<MenubarItem
							disabled={
								selectedGuestIds.length === 0 || fetcher.state !== 'idle'
							}
							className="w-full cursor-pointer hover:text-destructive disabled:opacity-50 disabled:cursor-not-allowed"
							asChild
						>
							<button
								type="button"
								onClick={() => manageSelectedGuests('Not-Going')}
							>
								Mark as Not Going
							</button>
						</MenubarItem>
					</MenubarContent>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger className="cursor-pointer">
						<UserAdd01Icon className="size-4 mr-2" /> <span>Add guests</span>
					</MenubarTrigger>
					<MenubarContent>
						<MenubarItem asChild className="cursor-pointer">
							<Link to={`/events/${eventId}/guests/new${serialize({tab, q})}`}>
								Add Manually
							</Link>
						</MenubarItem>
						<MenubarItem asChild className="cursor-pointer">
							<Link
								to={`/events/${eventId}/guests/new${serialize({tab, q, scan: true})}`}
							>
								Add from Document Scan
							</Link>
						</MenubarItem>
						<MenubarItem asChild className="cursor-pointer">
							<Link to={contactsPath}>Add from contacts</Link>
						</MenubarItem>
						<MenubarItem asChild className="cursor-pointer">
							<Link to={`/import?eventId=${eventId}`}>Add from CSV File</Link>
						</MenubarItem>
						<DropdownGuestCrmSub />
					</MenubarContent>
				</MenubarMenu>
				<MenubarMenu>
					<Tooltip>
						<TooltipTrigger asChild>
							<MenubarTrigger
								disabled={
									selectedGuestIds.length === 0 || fetcher.state !== 'idle'
								}
								className="cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
								asChild
							>
								<button
									type="button"
									onClick={() => manageSelectedGuests('Remove')}
								>
									<UserMinus01Icon
										className={cn('size-4', {
											'text-destructive':
												selectedGuestIds.length > 0 && fetcher.state === 'idle',
										})}
									/>
									<span className="sr-only">Remove selected guests</span>
								</button>
							</MenubarTrigger>
						</TooltipTrigger>
						<TooltipContent>
							{selectedGuestIds.length === 0
								? 'Select guests from list view to remove them'
								: 'Remove selected guests'}
						</TooltipContent>
					</Tooltip>
				</MenubarMenu>
			</Menubar>
		</div>
	)
}
