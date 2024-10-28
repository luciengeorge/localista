import {
	Add01Icon,
	File02Icon,
	UserAdd02Icon,
	UserGroupIcon,
} from '@hugeicons/react'
import {Link, useFetcher} from '@remix-run/react'
import {useCallback, useEffect, useRef} from 'react'
import {
	AuthenticityTokenInput,
	useAuthenticityToken,
} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {z} from 'zod'
import {type action as sampleContactsAction} from '~/routes/api+/contacts+/sample'
import {type loader as eventsLoader} from '~/routes/api+/events+/index'

import {type action as contactsAction} from '~/routes/api+/contacts+/index'
import {type loader as groupsLoader} from '~/routes/api+/groups+/index'
import {cn, useIsPending} from '~/utils/misc'
import {EventMenuBarItem} from './event_menu_bar_item'
import {GroupMenuBarItem} from './group_menu_bar_item'
import {
	Menubar,
	MenubarContent,
	MenubarItem,
	MenubarMenu,
	MenubarSeparator,
	MenubarTrigger,
} from './ui/menubar'

interface ContactsBulkActionsProps {
	selectedContactIds: string[]
}

export const AddContactsSchema = z.object({
	ids: z.array(z.string()),
	redirectTo: z.string().optional(),
})

export function ContactsBulkActions({
	selectedContactIds,
}: ContactsBulkActionsProps) {
	const eventsFetcher = useFetcher<typeof eventsLoader>()
	const fetcher = useFetcher<typeof sampleContactsAction>()
	const groupsFetcher = useFetcher<typeof groupsLoader>()
	const deleteFetcher = useFetcher<typeof contactsAction>()
	const isPending = useIsPending({formAction: '/contacts/sample'})
	const formRef = useRef<HTMLFormElement>(null)
	const csrfToken = useAuthenticityToken()

	const handleOnClick = useCallback(() => {
		if (formRef.current) {
			fetcher.submit(formRef.current)
		}
	}, [fetcher])

	const handleOnDeleteClick = useCallback(
		(e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
			e.preventDefault()
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			for (const id of selectedContactIds) {
				formData.append('ids', id)
			}
			deleteFetcher.submit(formData, {
				method: 'POST',
				action: '/api/contacts',
			})
		},
		[csrfToken, deleteFetcher, selectedContactIds],
	)

	useEffect(() => {
		if (eventsFetcher.state === 'idle' && !eventsFetcher.data) {
			eventsFetcher.load('/api/events')
		}
	}, [eventsFetcher])

	useEffect(() => {
		if (groupsFetcher.state === 'idle' && !groupsFetcher.data) {
			groupsFetcher.load('/api/groups')
		}
	}, [groupsFetcher])

	return (
		<div className="flex items-center justify-center h-9">
			<Menubar className="overflow-scroll">
				<MenubarMenu>
					<MenubarTrigger className="cursor-pointer shrink-0">
						Add Contact
					</MenubarTrigger>
					<MenubarContent>
						<MenubarItem className="cursor-pointer" asChild>
							<Link to="/contacts/new" className="flex items-center gap-3">
								<UserAdd02Icon className="size-4" /> Add contact manually
							</Link>
						</MenubarItem>
						<MenubarItem
							className="cursor-pointer"
							asChild
							onClick={handleOnClick}
						>
							<fetcher.Form
								action="/contacts/sample"
								method="POST"
								className="w-full p-0"
								ref={formRef}
							>
								<AuthenticityTokenInput />
								<HoneypotInputs />
								<button
									type="submit"
									className="flex items-center gap-3 size-full px-2 py-1.5"
									disabled={isPending}
								>
									<UserGroupIcon className="size-4" /> Add 10 sample contacts
								</button>
							</fetcher.Form>
						</MenubarItem>
						<MenubarItem className="cursor-pointer" asChild>
							<Link to="/contacts/import" className="flex items-center gap-3">
								<File02Icon className="size-4" /> Import contacts from CSV
							</Link>
						</MenubarItem>
					</MenubarContent>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger className="cursor-pointer shrink-0">
						Add to event
					</MenubarTrigger>
					<MenubarContent>
						{!eventsFetcher.data ? (
							<span className="text-gray-500 italic px-3">
								Loading events...
							</span>
						) : (
							<>
								{eventsFetcher.data.events.map(event => (
									<EventMenuBarItem
										event={event}
										key={event.id}
										selectedContactIds={selectedContactIds}
									/>
								))}
								{eventsFetcher.data.events.length > 0 ? (
									<MenubarSeparator />
								) : null}
								<MenubarItem className="cursor-pointer" asChild>
									<Link to="/events/new" className="flex items-center gap-3">
										<Add01Icon className="size-4" /> Create new event
									</Link>
								</MenubarItem>
							</>
						)}
					</MenubarContent>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger className="cursor-pointer shrink-0">
						Add to group
					</MenubarTrigger>
					<MenubarContent>
						{!groupsFetcher.data ? (
							<span className="text-gray-500 italic px-3">
								Loading groups...
							</span>
						) : (
							<>
								{groupsFetcher.data.groups.map(group => (
									<GroupMenuBarItem
										group={group}
										key={group.id}
										selectedContactIds={selectedContactIds}
									/>
								))}
								{groupsFetcher.data?.groups.length > 0 ? (
									<MenubarSeparator />
								) : null}
								<MenubarItem className="cursor-pointer" asChild>
									<Link to="/groups/new" className="flex items-center gap-3">
										<Add01Icon className="size-4" /> Create new group
									</Link>
								</MenubarItem>
							</>
						)}
					</MenubarContent>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger
						className={cn(
							'shrink-0',
							selectedContactIds.length === 0
								? 'cursor-not-allowed'
								: 'cursor-pointer',
						)}
						asChild
					>
						<button
							type="submit"
							className={cn(
								'size-full text-left',
								selectedContactIds.length === 0 ? 'cursor-not-allowed' : '',
							)}
							disabled={selectedContactIds.length === 0}
							onClick={handleOnDeleteClick}
						>
							Delete
						</button>
					</MenubarTrigger>
				</MenubarMenu>
			</Menubar>
		</div>
	)
}
