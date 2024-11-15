import {
	AddTeamIcon,
	Calendar01Icon,
	CalendarAdd01Icon,
	CalendarLove01Icon,
	CloudUploadIcon,
	DashboardSquare01Icon,
	SquareLock01Icon,
	UserAccountIcon,
	UserAdd01Icon,
	UserGroupIcon,
	UserMultipleIcon,
} from '@hugeicons/react'
import {Link, useFetcher, useNavigate} from '@remix-run/react'
import {CommandLoading} from 'cmdk'
import {useCallback, useEffect} from 'react'
import {type loader as eventsLoader} from '~/routes/api+/events+/index'
import {type loader as groupsLoader} from '~/routes/api+/groups+/index'
import {
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from './ui/command'
import {DialogTitle} from './ui/dialog'
import {useSidebar} from './ui/sidebar'

export function CommandMenu({
	open,
	setOpen,
}: {
	open: boolean
	setOpen: React.Dispatch<React.SetStateAction<boolean>>
}) {
	const eventsFetcher = useFetcher<typeof eventsLoader>()
	const groupsFetcher = useFetcher<typeof groupsLoader>()
	const loading =
		eventsFetcher.state === 'loading' || groupsFetcher.state === 'loading'
	const navigate = useNavigate()
	const {isMobile, setOpenMobile} = useSidebar()
	const groups = [
		{
			name: 'Pages',
			items: [
				{name: 'Events', to: '/events', Icon: CalendarLove01Icon},
				{name: 'New Event', to: '/events/new', Icon: CalendarAdd01Icon},
				{name: 'Contacts', to: '/contacts', Icon: UserMultipleIcon},
				{
					name: 'Import Contacts',
					to: '/contacts/import',
					Icon: CloudUploadIcon,
				},
				{name: 'Create Contact', to: '/contacts/new', Icon: UserAdd01Icon},
				{name: 'Groups', to: '/groups', Icon: UserGroupIcon},
				{name: 'Create Group', to: '/groups/new', Icon: AddTeamIcon},
				{name: 'Settings', to: '/settings', Icon: UserAccountIcon},
				{
					name: 'Integrations',
					to: '/settings/integrations',
					Icon: DashboardSquare01Icon,
				},
				{
					name: 'Manage Access',
					to: '/settings/members',
					Icon: SquareLock01Icon,
				},
			],
		},
		{
			name: 'Events',
			items:
				eventsFetcher.data?.events.map(event => ({
					name: event.title,
					to: `/events/${event.id}`,
					Icon: Calendar01Icon,
				})) ?? [],
		},
		{
			name: 'Groups',
			items:
				groupsFetcher.data?.groups.map(group => ({
					name: group.name,
					to: `/groups/${group.id}`,
					Icon: UserMultipleIcon,
				})) ?? [],
		},
	]

	const handleOnClick = useCallback(
		(to: string) => {
			if (isMobile) {
				setOpenMobile(false)
			}
			setOpen(false)
			navigate(to)
		},
		[isMobile, navigate, setOpen, setOpenMobile],
	)

	useEffect(() => {
		if (open && eventsFetcher.state === 'idle' && !eventsFetcher.data) {
			eventsFetcher.load('/api/events')
		}
	}, [eventsFetcher, open])

	useEffect(() => {
		if (open && groupsFetcher.state === 'idle' && !groupsFetcher.data) {
			groupsFetcher.load('/api/groups')
		}
	}, [groupsFetcher, open])

	useEffect(() => {
		function handleKeyDown(e: KeyboardEvent) {
			if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
				e.preventDefault()
				setOpen(open => !open)
			}
		}
		document.addEventListener('keydown', handleKeyDown)
		return () => document.removeEventListener('keydown', handleKeyDown)
	}, [setOpen])

	return (
		<CommandDialog open={open} onOpenChange={setOpen} center>
			<DialogTitle className="sr-only">Search for anything</DialogTitle>
			<CommandInput placeholder="Type a command or search..." />
			<CommandList className="max-h-96 overflow-scroll">
				<CommandEmpty>No results found.</CommandEmpty>
				{loading ? (
					<CommandLoading>Loading...</CommandLoading>
				) : (
					groups.map(group => (
						<CommandGroup key={group.name} heading={group.name}>
							{group.items.length > 0 ? (
								group.items.map(item => (
									<CommandItem
										key={item.name}
										onClick={() => handleOnClick(item.to)}
										onSelect={() => handleOnClick(item.to)}
										className="w-full cursor-pointer !p-0"
									>
										<Link
											to={item.to}
											className="w-full h-full px-2 py-3 !text-inherit flex items-center gap-4 hover:bg-secondary-100 rounded-lg"
											prefetch="intent"
										>
											<item.Icon className="size-4" />
											<span>{item.name}</span>
										</Link>
									</CommandItem>
								))
							) : (
								<span className="px-2 italic text-gray-500">
									No {group.name.toLowerCase()} found
								</span>
							)}
						</CommandGroup>
					))
				)}
			</CommandList>
		</CommandDialog>
	)
}
