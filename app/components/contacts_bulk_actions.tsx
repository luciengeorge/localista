import {
	Add01Icon,
	ArrowDown01Icon,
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

import {ScanLineIcon} from 'lucide-react'
import {parseAsInteger, parseAsString, useQueryState} from 'nuqs'
import {match} from 'ts-pattern'
import {type action as contactsAction} from '~/routes/api+/contacts+/route'
import {
	GROUP_PATH_REGEX,
	type loader as groupsLoader,
} from '~/routes/api+/groups+/index'
import {serialize} from '~/routes/contacts'
import {EVENT_PATH_REGEX} from '~/routes/events+/$id+/index'
import {cn, useIsPending} from '~/utils/misc'
import {type Action} from './contacts_table'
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
	actions: Action[]
}

export const AddContactsSchema = z.object({
	ids: z.array(z.string()),
	redirectTo: z.string().optional(),
	eventId: z.string().optional(),
})

export function ContactsBulkActions({
	selectedContactIds,
	actions = [],
}: ContactsBulkActionsProps) {
	const eventsFetcher = useFetcher<typeof eventsLoader>()
	const fetcher = useFetcher<typeof sampleContactsAction>()
	const groupsFetcher = useFetcher<typeof groupsLoader>()
	const deleteFetcher = useFetcher<typeof contactsAction>()
	const isPending = useIsPending({formAction: '/contacts/sample'})
	const formRef = useRef<HTMLFormElement>(null)
	const csrfToken = useAuthenticityToken()
	const [redirectTo] = useQueryState('redirectTo', parseAsString)
	const [page] = useQueryState('page', parseAsInteger.withDefault(1))
	const [q] = useQueryState('q')
	const eventId = redirectTo?.match(EVENT_PATH_REGEX)?.groups?.eventId
	const groupId = redirectTo?.match(GROUP_PATH_REGEX)?.groups?.groupId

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
			const path = eventId ? `/api/events?eventId=${eventId}` : '/api/events'
			eventsFetcher.load(path)
		}
	}, [eventsFetcher, eventId])

	useEffect(() => {
		if (groupsFetcher.state === 'idle' && !groupsFetcher.data) {
			const path = groupId ? `/api/groups?groupId=${groupId}` : '/api/groups'
			groupsFetcher.load(path)
		}
	}, [groupsFetcher, groupId])

	return (
		<div className="flex items-center justify-start w-full xl:w-auto">
			<Menubar className="overflow-x-auto">
				<MenubarMenu>
					<MenubarTrigger className="cursor-pointer shrink-0 gap-2">
						Add Contact <ArrowDown01Icon className="size-3" />
					</MenubarTrigger>
					<MenubarContent>
						<MenubarItem className="cursor-pointer" asChild>
							<Link
								to={`/contacts/new${serialize({q, page, redirectTo})}`}
								className="flex items-center gap-3"
							>
								<UserAdd02Icon className="size-4" /> Add contact manually
							</Link>
						</MenubarItem>
						<MenubarItem className="cursor-pointer" asChild>
							<Link
								to={`/contacts/new${serialize({q, page, redirectTo, scan: true})}`}
								className="flex items-center gap-3"
							>
								<ScanLineIcon className="size-4" /> Scan contact document
							</Link>
						</MenubarItem>
						<MenubarItem
							className="cursor-pointer"
							asChild
							onClick={handleOnClick}
						>
							<fetcher.Form
								action="/api/contacts/sample"
								method="POST"
								className="w-full !p-0"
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
							<Link to="/import" className="flex items-center gap-3">
								<File02Icon className="size-4" /> Import contacts from CSV
							</Link>
						</MenubarItem>
					</MenubarContent>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger className="cursor-pointer shrink-0 gap-2">
						Add to event <ArrowDown01Icon className="size-3" />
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
										events={eventsFetcher.data!.events}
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
					<MenubarTrigger className="cursor-pointer shrink-0 gap-2">
						Add to group <ArrowDown01Icon className="size-3" />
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
										groups={groupsFetcher.data!.groups}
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
					<MenubarTrigger className="cursor-pointer shrink-0 gap-2">
						More <ArrowDown01Icon className="size-3" />
						<MenubarContent>
							{actions.map(action => (
								<MenubarItem key={action.id} asChild className="cursor-pointer">
									{match(action)
										.with({type: 'link'}, ({to, text}) => (
											<Link to={to}>{text}</Link>
										))
										.with({type: 'button'}, ({text, onClick}) => (
											<button type="button" onClick={onClick}>
												{text}
											</button>
										))
										.exhaustive()}
								</MenubarItem>
							))}
							<MenubarItem
								asChild
								className={cn(
									'shrink-0',
									selectedContactIds.length === 0
										? 'cursor-not-allowed'
										: 'cursor-pointer',
								)}
								disabled={selectedContactIds.length === 0}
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
									Delete selected contacts
								</button>
							</MenubarItem>
						</MenubarContent>
					</MenubarTrigger>
				</MenubarMenu>
			</Menubar>
		</div>
	)
}
