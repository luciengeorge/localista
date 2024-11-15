import {
	CallEnd01Icon,
	HourglassIcon,
	HourglassOffIcon,
	LicenseDraftIcon,
	PlusSignIcon,
} from '@hugeicons/react'
import {useFetcher, useSearchParams} from '@remix-run/react'
import {useRef, useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {Button} from '~/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {type action as EndConversationAction} from '~/routes/api+/conversations+/$id.end'
import type {loader as guestLoader} from '~/routes/api+/guests+/$id'
import {formatDateTime, formatTimeDuration} from '~/utils/misc'
import {Card} from '../ui/card'

type loaderReturnType = Awaited<ReturnType<typeof guestLoader>>
type ConversationType = Extract<
	loaderReturnType,
	{status: 'success'}
>['guest']['conversations'][number]

export function ConversationCard({
	userId,
	conversation,
}: {
	userId: string
	conversation: ConversationType
}) {
	const [, setSearchParams] = useSearchParams()

	const [confirmEndOpen, setConfirmEndOpen] = useState(false)
	const conversationEndFormRef = useRef<HTMLFormElement | null>(null)
	const conversationEndFetcher = useFetcher<typeof EndConversationAction>()

	function conversationEndSubmit() {
		if (
			!conversation ||
			conversationEndFetcher.state !== 'idle' ||
			!conversationEndFormRef.current
		)
			return
		conversationEndFetcher.submit(conversationEndFormRef.current)
	}

	return (
		<>
			<Dialog open={confirmEndOpen} onOpenChange={setConfirmEndOpen}>
				<DialogContent forceMount>
					<DialogHeader>
						<DialogTitle>End this Conversation?</DialogTitle>
						<DialogDescription>
							Are you sure you want to end this conversation? <br /> This action
							is permanent and cannot be undone.
						</DialogDescription>
						<div className="flex items-center gap-x-2 w-fit mx-auto mt-4">
							<conversationEndFetcher.Form
								ref={conversationEndFormRef}
								action={`/api/conversations/${conversation.id}/end`}
								method="POST"
							>
								<AuthenticityTokenInput />
								<HoneypotInputs />
								<div className="flex items-center gap-2">
									<Button
										type="button"
										disabled={conversationEndFetcher.state !== 'idle'}
										variant="destructive"
										onClick={conversationEndSubmit}
									>
										Confirm
									</Button>
									<Button
										type="button"
										variant="default"
										onClick={() => setConfirmEndOpen(false)}
									>
										Cancel
									</Button>
								</div>
							</conversationEndFetcher.Form>
						</div>
					</DialogHeader>
				</DialogContent>
			</Dialog>
			<Card
				key={`conversation-${conversation.id}`}
				className="relative flex flex-col gap-y-2 p-3"
			>
				<div className="flex items-start sm:items-center justify-between w-full text-secondary">
					<p className="flex items-center gap-x-2 ">
						<span className="text-secondary">#{conversation.number}</span>
						<span className="text-primary">
							{conversation.user.firstName + ' ' + conversation.user.lastName}
						</span>
						<span className="hidden sm:block text-xs">
							{formatDateTime(conversation.startedAt)}
						</span>
						<span className="sm:hidden text-xs">
							{formatDateTime(conversation.startedAt, {compact: true})}
						</span>
					</p>
					<div className="flex flex-col items-end sm:flex-row sm:items-center gap-2 text-secondary">
						{!conversation.endedAt ? (
							<p className="flex items-center gap-x-1 text-green-400">
								<span className="size-2 rounded-full bg-green-400"></span>
								<span className="!text-xs">Active</span>
							</p>
						) : (
							<p className="flex items-center gap-x-1 text-gray-500">
								<span className="size-2 rounded-full bg-gray-500"></span>
								<span className="!text-xs">Ended</span>
							</p>
						)}{' '}
						<p className="flex items-center gap-x-1 text-xs">
							{!conversation.endedAt ? (
								<HourglassIcon className="size-[10px] text-secondary" />
							) : (
								<HourglassOffIcon className="size-[10px] text-secondary" />
							)}
							{formatTimeDuration(
								conversation.endedAt
									? conversation.endedAt.getTime() -
											conversation.startedAt.getTime()
									: new Date().getTime() - conversation.startedAt.getTime(),
							)}
						</p>
					</div>
				</div>
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-x-1">
						<Button
							disabled={conversation.notes.length === 0}
							type="button"
							variant="default"
							className="flex items-center gap-x-1 w-fit !text-secondary"
							aria-label="View Conversation Notes"
							onClick={() =>
								setSearchParams(prev => {
									prev.set('detailsTab', 'notes')
									prev.set('highlightedConversation', `${conversation.number}`)
									return prev
								})
							}
						>
							<span>
								{conversation.notes.length} Note
								{conversation.notes.length === 1 ? '' : 's'}
							</span>
							<LicenseDraftIcon className="size-4" />
						</Button>
						{!conversation.endedAt ? (
							<Button
								type="button"
								variant="default"
								className="flex items-center gap-x-1 w-fit"
								onClick={() =>
									setSearchParams(prev => {
										prev.set('detailsTab', 'notes')
										prev.set('noteCreateMode', 'true')
										return prev
									})
								}
							>
								<PlusSignIcon className="text-primary size-4" />
							</Button>
						) : null}
					</div>
					{!conversation.endedAt && userId === conversation.user.id ? (
						<Button
							type="button"
							variant="destructive"
							className="flex items-center gap-x-2 w-fit bg-red-500"
							onClick={() => setConfirmEndOpen(true)}
						>
							<span>End</span>
							<CallEnd01Icon className="size-4" />
						</Button>
					) : null}
				</div>
			</Card>
		</>
	)
}
