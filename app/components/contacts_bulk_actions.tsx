import {useFetcher} from '@remix-run/react'
import {useCallback, useEffect} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {type loader as eventsLoader} from '~/routes/api+/events+/index'
import {type action as guestsAction} from '~/routes/events+/$eventId_+/guests'
import {
	Menubar,
	MenubarContent,
	MenubarItem,
	MenubarMenu,
	MenubarTrigger,
} from './ui/menubar'

interface ContactsBulkActionsProps {
	selectedContactIds: Set<string>
}

export function ContactsBulkActions({
	selectedContactIds,
}: ContactsBulkActionsProps) {
	const fetcher = useFetcher<typeof eventsLoader>()
	const submitFetcher = useFetcher<typeof guestsAction>()
	const handleOnClick = useCallback(
		(e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
			const form = e.currentTarget.querySelector('form')
			if (form) {
				submitFetcher.submit(form)
			}
		},
		[submitFetcher],
	)

	useEffect(() => {
		if (fetcher.state === 'idle' && !fetcher.data) {
			fetcher.load('/api/events')
		}
	}, [fetcher])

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
						{!fetcher.data ? (
							<span className="text-gray-500 italic">Loading events...</span>
						) : (
							fetcher.data.events.map(event => (
								<MenubarItem
									className="cursor-pointer"
									key={event.id}
									onClick={handleOnClick}
								>
									<fetcher.Form
										action={`/events/${event.id}/guests`}
										method="POST"
									>
										<AuthenticityTokenInput />
										<HoneypotInputs />
										<button type="submit">{event.title}</button>
									</fetcher.Form>
								</MenubarItem>
							))
						)}
					</MenubarContent>
				</MenubarMenu>
				<MenubarMenu>
					<MenubarTrigger className="cursor-pointer">
						Add to group
					</MenubarTrigger>
					<MenubarContent>
						{!fetcher.data ? (
							<span className="text-gray-500 italic">Loading events...</span>
						) : (
							fetcher.data.events.map(event => (
								<MenubarItem
									className="cursor-pointer"
									key={event.id}
									onClick={handleOnClick}
								>
									<fetcher.Form
										action={`/events/${event.id}/guests`}
										method="POST"
									>
										<AuthenticityTokenInput />
										<HoneypotInputs />
										<button type="submit">{event.title}</button>
									</fetcher.Form>
								</MenubarItem>
							))
						)}
					</MenubarContent>
				</MenubarMenu>
			</Menubar>
		</div>
	)
}
