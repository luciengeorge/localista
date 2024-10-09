import {Add01Icon} from '@hugeicons/react'
import {Link, useFetcher, useSearchParams} from '@remix-run/react'
import {useCallback, useEffect} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {type loader as eventsLoader} from '~/routes/api+/events+/index'
import {type action as membersAction} from '~/routes/api+/groups+/$id.members'
import {type loader as groupsLoader} from '~/routes/api+/groups+/index'
import {type action as guestsAction} from '~/routes/events+/$id_+/_setup+/guests'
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
	// const deleteContactsFetcher = useFetcher<typeof deleteContactsAction>()
	const groupsFetcher = useFetcher<typeof groupsLoader>()
	const [searchParams] = useSearchParams()
	const redirectTo = searchParams.get('redirectTo')

	const handleOnClick = useCallback(
		(e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
			const form = e.currentTarget.querySelector('form')
			if (form) {
				submitGuestsFetcher.submit(form)
			}
		},
		[submitGuestsFetcher],
	)

	const handleGroupOnClick = useCallback(
		(e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
			const form = e.currentTarget.querySelector('form')
			if (form) {
				submitGroupsFetcher.submit(form)
			}
		},
		[submitGroupsFetcher],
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

	if (selectedContactIds.size === 0) {
		return null
	}
	return (
		<div className="flex items-center justify-center h-9">
			<Menubar>
				<MenubarMenu>
					<MenubarTrigger className="cursor-pointer">
						Add to event
					</MenubarTrigger>
					<MenubarContent>
						{!eventsFetcher.data ? (
							<span className="text-gray-500 italic px-3">
								Loading events...
							</span>
						) : eventsFetcher.data.events.length > 0 ? (
							<>
								{eventsFetcher.data.events.map(event => (
									<MenubarItem
										className="cursor-pointer p-0"
										key={event.id}
										onClick={handleOnClick}
									>
										<submitGuestsFetcher.Form
											action={`/events/${event.id}/guests`}
											method="POST"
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
								<MenubarSeparator />
								<MenubarItem className="cursor-pointer" asChild>
									<Link to="/events/new" className="flex items-center gap-3">
										<Add01Icon className="size-4" /> Create new event
									</Link>
								</MenubarItem>
							</>
						) : (
							<MenubarItem className="cursor-pointer" asChild>
								<Link to="/events/new" className="flex items-center gap-3">
									<Add01Icon className="size-4" /> Create new event
								</Link>
							</MenubarItem>
						)}
					</MenubarContent>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger className="cursor-pointer">
						Add to group
					</MenubarTrigger>
					<MenubarContent>
						{!groupsFetcher.data ? (
							<span className="text-gray-500 italic px-3">
								Loading groups...
							</span>
						) : groupsFetcher.data.groups.length > 0 ? (
							<>
								{groupsFetcher.data.groups.map(group => (
									<MenubarItem
										className="cursor-pointer"
										key={group.id}
										onClick={handleGroupOnClick}
									>
										<submitGroupsFetcher.Form
											action={`/api/groups/${group.id}/members`}
											method="POST"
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
											<button type="submit">{group.name}</button>
										</submitGroupsFetcher.Form>
									</MenubarItem>
								))}
								<MenubarSeparator />
								<MenubarItem className="cursor-pointer" asChild>
									<Link to="/groups/new" className="flex items-center gap-3">
										<Add01Icon className="size-4" /> Create new group
									</Link>
								</MenubarItem>
							</>
						) : (
							<MenubarItem className="cursor-pointer" asChild>
								<Link to="/groups/new" className="flex items-center gap-3">
									<Add01Icon className="size-4" /> Create new group
								</Link>
							</MenubarItem>
						)}
					</MenubarContent>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger className="cursor-pointer">Actions</MenubarTrigger>
					<MenubarContent>
						<MenubarItem asChild>
							<Form method="POST" action="/api/contacts" className="size-full">
								<button type="submit" className="size-full text-left">
									Delete
								</button>
							</Form>
						</MenubarItem>
					</MenubarContent>
				</MenubarMenu>
			</Menubar>
		</div>
	)
}
