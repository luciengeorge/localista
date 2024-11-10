import {
	ArrowLeft01Icon,
	ArrowRight01Icon,
	CheckmarkBadge01Icon,
	Clock01Icon,
	EyeIcon,
	Mail02Icon,
	MailOpenIcon,
	SentIcon,
	UserIcon,
} from '@hugeicons/react'
import {useFetcher, useLoaderData} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {format} from 'date-fns'
import {useCallback, useEffect, useRef} from 'react'
import {useSpinDelay} from 'spin-delay'
import {type loader as communicationLoader} from '~/routes/api+/communications+/$id'
import {
	type loader as campaignLoader,
	type LoaderReturnType,
} from '~/routes/events+/$id_+/campaign_.summary'
import {formatAddress} from '~/utils/event_address'
import {cn, getEventPublicUrl} from '~/utils/misc'
import {Mustache} from '~/utils/mustache'
import {EditGuestCommunicationForm} from './edit_guest_communication_form'
import {Badge} from './ui/badge'
import {Skeleton} from './ui/skeleton'

export function Communication({
	communication,
	contact,
}: {
	communication: Awaited<LoaderReturnType['communications']>[number]
	contact: Awaited<LoaderReturnType['selectedContact']>
}) {
	const {event, user, emailAccount} = useLoaderData<typeof campaignLoader>()

	const fetcher = useFetcher<typeof communicationLoader>()
	const ref = useRef<HTMLIFrameElement>(null)
	const adjustSize = useCallback(() => {
		if (!ref.current) return

		ref.current.style.height =
			ref.current.contentWindow?.document.documentElement.scrollHeight + 'px'
	}, [])
	const isLoading = useSpinDelay(fetcher.state !== 'idle')

	useEffect(() => {
		adjustSize()
	}, [adjustSize])

	useEffect(() => {
		if (fetcher.state === 'idle' && !fetcher.data) {
			fetcher.load(`/api/communications/${communication.id}`)
		}
	}, [communication.id, fetcher])

	if (!contact) {
		return null
	}

	const html = Mustache.render(
		communication.body || communication.template.body,
		{
			firstName: contact.firstName,
			lastName: contact.lastName,
			eventName: event.title,
			eventDescription: event.description,
			eventLocation: event.address
				? formatAddress(event.address)
				: 'No location provided',
			eventLink: getEventPublicUrl({
				eventId: event.id,
				externalUrl: event.externalLandingPageUrl,
				clientSlug: event.client.slug,
			}),
			eventStartDate: format(event.startDate, 'EEEE, MMMM d, yyyy'),
			eventEndDate: format(event.endDate, 'EEEE, MMMM d, yyyy'),
			eventStartTime: format(event.startDate, 'hh:mm aaa'),
			eventEndTime: format(event.endDate, 'hh:mm aaa'),
		},
	)

	return (
		<div className="space-y-4" key={communication.id}>
			<div
				className={cn(
					'bg-white p-3 border-2 border-transparent rounded-lg flex flex-col gap-3 h-full',
					{
						'border-emerald-500': fetcher.data?.email?.sentAt,
					},
				)}
			>
				<div className="flex items-start justify-between relative">
					<div className="space-y-2">
						{communication.template.type ? (
							<Badge variant="primary" className="gap-1">
								<MailOpenIcon className="size-5 text-white" />
								<span>{capitalCase(communication.template.type)}</span>
							</Badge>
						) : null}
						<div className="flex flex-col sm:flex-row sm:items-center space-x-2">
							<div className="flex items-center gap-2">
								<Mail02Icon className="size-5 text-gray-400" />
								<span className="font-semibold">Subject</span>
							</div>
							<span>
								{communication.subject || communication.template.subject}
							</span>
						</div>
						<div className="flex flex-col sm:flex-row sm:items-center space-x-2">
							<div className="flex items-center gap-2">
								<SentIcon className="size-5 text-gray-400" />
								<span className="font-semibold">from</span>
							</div>
							<div className="flex items-center overflow-scroll">
								<span className="shrink-0">{`${user.firstName} ${user.lastName}`}</span>
								{emailAccount?.email ? (
									<div className="shrink-0 flex items-center text-sm">
										<ArrowLeft01Icon className="size-4" type="standard" />
										{emailAccount.email}
										<ArrowRight01Icon className="size-4" type="standard" />
									</div>
								) : null}
							</div>
						</div>
						<div className="flex flex-col sm:flex-row sm:items-center space-x-2">
							<div className="flex items-center gap-2">
								<UserIcon className="size-5 text-gray-400" />
								<span className="font-semibold">To</span>
							</div>
							<span className="flex items-center  overflow-scroll">
								<span className="shrink-0">{`${contact.firstName} ${contact.lastName}`}</span>
								<div className="flex items-center text-sm">
									<ArrowLeft01Icon className="size-4" type="standard" />
									{`${contact.email}`}
									<ArrowRight01Icon className="size-4" type="standard" />
								</div>
							</span>
						</div>
						<div className="flex flex-col sm:flex-row sm:items-center space-x-2">
							<div className="flex items-center gap-2">
								<EyeIcon className="size-5 text-gray-400" />
								<span className="font-semibold">Preview</span>
							</div>
							<span>
								{communication.previewText ||
									communication.template.previewText}
							</span>
						</div>
						<div className="flex items-center space-x-2 min-h-6">
							{isLoading ? (
								<Skeleton className="h-6 w-48" />
							) : fetcher.data ? (
								<Badge
									variant={fetcher.data.email?.sentAt ? 'success' : 'warning'}
									className="gap-1"
								>
									{fetcher.data.email?.sentAt ? (
										<SentIcon className="size-5" />
									) : (
										<Clock01Icon className="size-5" />
									)}
									{fetcher.data.email?.sentAt ||
									fetcher.data.communication.sendAt
										? format(
												fetcher.data.email?.sentAt ||
													fetcher.data.communication?.sendAt ||
													new Date(),
												"MMM d, yyyy 'at' h:mm aaa",
											)
										: 'now'}
								</Badge>
							) : null}
						</div>
					</div>
					{communication.messageId ? (
						<CheckmarkBadge01Icon
							className="size-6 text-emerald-600"
							variant="solid"
						/>
					) : (
						<EditGuestCommunicationForm communication={communication} />
					)}
				</div>
				<iframe
					title="Email Preview"
					srcDoc={html}
					style={{width: '100%', border: 'none'}}
					className="grow shrink-0"
					sandbox="allow-same-origin allow-scripts"
					ref={ref}
					onLoad={adjustSize}
				/>
			</div>
		</div>
	)
}
