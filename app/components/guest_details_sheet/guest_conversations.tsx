import {PlusSignCircleIcon} from '@hugeicons/react'
import {useFetcher} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {Button} from '~/components/ui/button'
import {ScrollArea} from '~/components/ui/scroll-area'
import {SheetFooter} from '~/components/ui/sheet'
import {type action as createConversationAction} from '~/routes/api+/conversations+/route'
import {type LoaderReturnType} from '~/routes/api+/guests+/$id+/route'
import {CONVERSATION_CREATE_KEY} from '~/routes/events+/$id+/guests+/$guestId+'
import {ConversationCard} from './conversation_card'

type GuestConversationsProps = {
	conversations: Extract<
		LoaderReturnType['data'],
		{status: 'success'}
	>['guest']['conversations']
	activeConversations: Extract<
		LoaderReturnType['data'],
		{status: 'success'}
	>['guest']['conversations']
	userId: string
	eventId: string
	guest:
		| Extract<LoaderReturnType['data'], {status: 'success'}>['guest']
		| undefined
	conversationCreateFormRef: React.MutableRefObject<HTMLFormElement | null>
	userActiveConversation:
		| Extract<
				LoaderReturnType['data'],
				{status: 'success'}
		  >['guest']['conversations'][number]
		| undefined
	conversationCreateSubmit: () => void
}

export function GuestConversations({
	conversations,
	activeConversations,
	userId,
	eventId,
	guest,
	conversationCreateFormRef,
	userActiveConversation,
	conversationCreateSubmit,
}: GuestConversationsProps) {
	const [, setCurrentTab] = useQueryState('detailsTab')
	const [guestId] = useQueryState('guestId')
	const pastConversations =
		conversations.filter(conversation => conversation.endedAt) ?? []
	const conversationCreateFetcher = useFetcher<typeof createConversationAction>(
		{
			key: `${CONVERSATION_CREATE_KEY}-${guestId}`,
		},
	)

	return (
		<>
			<ScrollArea className="w-full h-1/2 flex-grow">
				<div className="flex flex-col gap-y-2">
					{conversations.length > 0 ? (
						<>
							<p>Active</p>
							{activeConversations.length > 0 ? (
								<>
									{activeConversations.map(conversation => (
										<ConversationCard
											key={`conversation-${conversation.id}`}
											userId={userId}
											conversation={conversation}
										/>
									))}
								</>
							) : (
								<p className="my-2 text-secondary">No active conversations</p>
							)}
							<p>Past</p>
							{pastConversations.length > 0 ? (
								<>
									{pastConversations.map(conversation => (
										<ConversationCard
											key={`conversation-${conversation.id}`}
											userId={userId}
											conversation={conversation}
										/>
									))}
								</>
							) : (
								<p className="my-2 text-secondary">No past conversations</p>
							)}
						</>
					) : (
						<div>
							<p className="text-center">No conversations found</p>
							{guest?.checkedIn ? (
								<p className="text-center text-xs font-light text-secondary mb-4">
									get started by creating a{' '}
									<button
										type="button"
										disabled={conversationCreateFetcher.state !== 'idle'}
										className="outline-none text-xs inline text-primary hover:opacity-85 transition-opacity"
										onClick={conversationCreateSubmit}
									>
										new
									</button>{' '}
									conversation
								</p>
							) : (
								<p className="text-center text-xs text-secondary mt-1">
									<button
										type="button"
										className="outline-none text-xs inline text-primary hover:opacity-85 transition-opacity"
										onClick={() => setCurrentTab('about')}
									>
										check-in
									</button>{' '}
									this guest before creating a conversation
								</p>
							)}
						</div>
					)}
				</div>
			</ScrollArea>
			{guest?.checkedIn && !userActiveConversation ? (
				<SheetFooter className="pt-2 !flex-col gap-y-2">
					<conversationCreateFetcher.Form
						ref={conversationCreateFormRef}
						action="/api/conversations"
						method="POST"
					>
						<AuthenticityTokenInput />
						<HoneypotInputs />
						<input type="hidden" name="eventId" value={eventId} />
						<input type="hidden" name="guestId" value={guest.id} />
						<Button
							type="button"
							disabled={conversationCreateFetcher.state !== 'idle'}
							className="w-full"
							onClick={conversationCreateSubmit}
						>
							<span>New Conversation</span>
							<PlusSignCircleIcon variant="solid" className="size-4" />
						</Button>
					</conversationCreateFetcher.Form>
				</SheetFooter>
			) : null}
		</>
	)
}
