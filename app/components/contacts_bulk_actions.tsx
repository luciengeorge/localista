import {
	Add01Icon,
	File02Icon,
	UserAdd02Icon,
	UserGroupIcon,
} from '@hugeicons/react'
import {Link, useFetcher, useSearchParams} from '@remix-run/react'
import {useCallback, useEffect, useRef} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {type action as sampleContactsAction} from '~/routes/api+/contacts+/sample'
import {type loader as eventsLoader} from '~/routes/api+/events+/index'
import {type action as membersAction} from '~/routes/api+/groups+/$id.members'
import {type loader as groupsLoader} from '~/routes/api+/groups+/index'
import {type action as guestsAction} from '~/routes/events+/$id_+/guests'
import {cn, useIsPending} from '~/utils/misc'
import {Form} from './forms'
import {
	Menubar,
	MenubarContent,
	MenubarItem,
	MenubarMenu,
	MenubarSeparator,
	MenubarTrigger,
} from './ui/menubar'

interface ContactsBulkActionsProps {
	selectedContactIds: Set<string>
}

export function ContactsBulkActions({
	selectedContactIds,
}: ContactsBulkActionsProps) {
	const eventsFetcher = useFetcher<typeof eventsLoader>()
	const submitGuestsFetcher = useFetcher<typeof guestsAction>()
	const submitGroupsFetcher = useFetcher<typeof membersAction>()
	const sampleContactFetcher = useFetcher<typeof sampleContactsAction>()
	const groupsFetcher = useFetcher<typeof groupsLoader>()
	const [searchParams] = useSearchParams()
	const redirectTo = searchParams.get('redirectTo')
	const isPending = useIsPending({formAction: '/contacts/sample'})
	const submitGuestFormRef = useRef<HTMLFormElement>(null)
	const submitGroupFormRef = useRef<HTMLFormElement>(null)
	const sampleContactFormRef = useRef<HTMLFormElement>(null)

	const handleOnClick = useCallback(() => {
		if (submitGuestFormRef.current) {
			submitGuestsFetcher.submit(submitGuestFormRef.current)
		}
	}, [submitGuestsFetcher])

	const handleGroupOnClick = useCallback(() => {
		if (submitGroupFormRef.current) {
			submitGroupsFetcher.submit(submitGroupFormRef.current)
		}
	}, [submitGroupsFetcher])

	const handleSampleContactFormClick = useCallback(() => {
		if (sampleContactFormRef.current) {
			sampleContactFetcher.submit(sampleContactFormRef.current)
		}
	}, [sampleContactFetcher])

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
							onClick={handleSampleContactFormClick}
						>
							<sampleContactFetcher.Form
								action="/contacts/sample"
								method="POST"
								className="w-full p-0"
								ref={sampleContactFormRef}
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
							</sampleContactFetcher.Form>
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
									<MenubarItem
										className="cursor-pointer p-0"
										key={event.id}
										onClick={handleOnClick}
										disabled={selectedContactIds.size === 0}
									>
										<submitGuestsFetcher.Form
											action={`/events/${event.id}/guests`}
											method="POST"
											ref={submitGuestFormRef}
										>
											<AuthenticityTokenInput />
											<HoneypotInputs />
											{redirectTo ? (
												<input
													type="hidden"
													value={redirectTo}
													name="redirectTo"
												/>
											) : null}
											<button type="submit" className="size-full px-2 py-1.5">
												{event.title}
											</button>
										</submitGuestsFetcher.Form>
									</MenubarItem>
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
									<MenubarItem
										className="cursor-pointer"
										key={group.id}
										onClick={handleGroupOnClick}
										disabled={selectedContactIds.size === 0}
									>
										<submitGroupsFetcher.Form
											action={`/api/groups/${group.id}/members`}
											method="POST"
											ref={submitGroupFormRef}
										>
											<AuthenticityTokenInput />
											<HoneypotInputs />
											{redirectTo ? (
												<input
													type="hidden"
													value={redirectTo}
													name="redirectTo"
												/>
											) : null}
											<button
												type="submit"
												disabled={selectedContactIds.size === 0}
											>
												{group.name}
											</button>
										</submitGroupsFetcher.Form>
									</MenubarItem>
								))}
								{groupsFetcher.data.groups.length > 0 ? (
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
							selectedContactIds.size === 0
								? 'cursor-not-allowed'
								: 'cursor-pointer',
						)}
						asChild={selectedContactIds.size > 0}
						disabled={selectedContactIds.size === 0}
					>
						<Form method="POST" action="/api/contacts">
							<button
								type="submit"
								className={cn(
									'size-full text-left',
									selectedContactIds.size === 0 ? 'cursor-not-allowed' : '',
								)}
								disabled={selectedContactIds.size === 0}
							>
								Delete
							</button>
						</Form>
					</MenubarTrigger>
				</MenubarMenu>
			</Menubar>
		</div>
	)
}
