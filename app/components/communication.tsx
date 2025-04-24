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
import {type JSONContent, Maily} from '@maily-to/render'
import {type JsonValue} from '@prisma/client/runtime/library'
import {camelCase, capitalCase} from 'change-case'
import {isAfter, isBefore} from 'date-fns'
import {format, toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import {
	type ReactElement,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react'
import {useFetcher, useLoaderData} from 'react-router'
import {useSpinDelay} from 'spin-delay'
import {
	type action as communicationAction,
	type loader as communicationLoader,
} from '~/routes/api+/communications+/$id'
import {
	type loader as campaignSummaryGuestLoader,
	type LoaderReturnType,
} from '~/routes/events+/$id+/communication+/summary.$guestId'
import {CAMPAIGN_TEMPLATES} from '~/utils/communication/emails/schemas'
import {parseCustomFieldData} from '~/utils/custom-field/custom_field'
import {formatAddress, getEventPublicUrl} from '~/utils/events/events'
import {cn} from '~/utils/misc/misc'
import {EditGuestCommunicationForm} from './edit-guest-communication-form'
import {QrCode} from './emails/qr_code'
import {Badge} from './ui/badge'
import {Button} from './ui/button'
import {Skeleton} from './ui/skeleton'

export function Communication({
	communication,
	contact,
	customFields,
}: {
	communication: LoaderReturnType['guest']['communications'][number]
	contact: LoaderReturnType['guest']['contact']
	customFields: LoaderReturnType['customFields']
}) {
	const {guest, event, emailAccount, qrCodeUrl} =
		useLoaderData<typeof campaignSummaryGuestLoader>()
	const [isEditing, setIsEditing] = useState(false)
	const [previewHtml, setPreviewHtml] = useState<string>()
	const fetcher = useFetcher<typeof communicationLoader>()
	const emailSentAt = fetcher?.data?.email?.sentAt
	const communicationSendAt = fetcher?.data?.communication?.sendAt
	const ref = useRef<HTMLIFrameElement>(null)
	const adjustSize = useCallback(() => {
		if (!ref.current) return

		ref.current.style.height =
			ref.current.contentWindow?.document.documentElement.scrollHeight + 'px'
	}, [])
	const fetcherAction = useFetcher<typeof communicationAction>({
		key: `edit-communication-${communication.id}`,
	})
	const isLoading = useSpinDelay(fetcher.state !== 'idle')
	const variables = useMemo(() => {
		const startDate = toZonedTime(event.startDate, event.timezone)
		const endDate = toZonedTime(event.endDate, event.timezone)
		const imageUrl = event.image?.variants[0]?.url
		const data: {[key: string]: string | ReactElement} = {
			firstName: contact?.firstName ?? '',
			lastName: contact?.lastName ?? '',
			qrCode: qrCodeUrl ? <QrCode qrCodeUrl={qrCodeUrl} /> : '',
			eventName: event.title,
			...(imageUrl ? {eventImage: imageUrl} : {}),
			eventDescription: convert(event.description ?? ''),
			eventLocation: event.address
				? formatAddress(event.address)
				: 'No location provided',
			eventLink: getEventPublicUrl({
				eventId: event.id,
				externalUrl: event.externalLandingPageUrl,
				clientSlug: event.client.slug,
				token: guest?.token,
			}),
			eventStartDate: format(startDate, 'EEEE, MMMM d, yyyy'),
			eventEndDate: format(endDate, 'EEEE, MMMM d, yyyy'),
			eventStartTime: format(startDate, 'hh:mm aaa'),
			eventEndTime: format(endDate, 'hh:mm aaa'),
		}

		for (const contactCustomField of contact.contactCustomFields) {
			const customField = customFields.find(
				customField => customField.id === contactCustomField.customFieldId,
			)
			if (!customField) continue
			const customFieldData = {
				...((customField?.defaultData ?? {}) as Record<string, unknown>),
				...((contactCustomField.data ?? {}) as Record<string, unknown>),
			} as JsonValue
			data[camelCase(customField.name)] =
				parseCustomFieldData({
					datatype: customField.datatype,
					defaultData: customFieldData,
					id: customField.id,
				})?.value?.toString() ?? `[${camelCase(customField.name)}]`
		}

		return data
	}, [
		event.startDate,
		event.timezone,
		event.endDate,
		event.image?.variants,
		event.title,
		event.description,
		event.address,
		event.id,
		event.externalLandingPageUrl,
		event.client.slug,
		contact?.firstName,
		contact?.lastName,
		contact.contactCustomFields,
		qrCodeUrl,
		guest?.token,
		customFields,
	])

	useEffect(() => {
		adjustSize()
	}, [adjustSize])

	useEffect(() => {
		if (fetcher.state === 'idle' && !fetcher.data) {
			fetcher.load(`/api/communications/${communication.id}`)
		}
	}, [communication.id, fetcher])

	useEffect(() => {
		const maily = new Maily(
			(communication.rawBody ||
				communication.template.rawBody ||
				{}) as JSONContent,
		)
		// @ts-expect-error - variables has a react element in it
		maily.setVariableValues(variables)
		maily.render().then(setPreviewHtml)
	}, [communication.rawBody, communication.template.rawBody, variables])

	useEffect(() => {
		if (
			fetcherAction.state === 'idle' &&
			fetcherAction.data?.status === 'success'
		) {
			setIsEditing(false)
		}
	}, [communication.id, fetcherAction])

	if (!contact) {
		return null
	}

	if (
		!emailSentAt &&
		communicationSendAt &&
		isBefore(communicationSendAt, guest.createdAt)
	) {
		return null
	}

	if (
		!emailSentAt &&
		!communicationSendAt &&
		event.campaignSentAt &&
		isAfter(guest.createdAt, event.campaignSentAt)
	) {
		return null
	}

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
					</div>
					{fetcher.data?.email?.sentAt ? (
						<CheckmarkBadge01Icon
							className="size-6 text-emerald-600"
							variant="solid"
						/>
					) : communication.template.type &&
					  CAMPAIGN_TEMPLATES.includes(communication.template.type) ? (
						<Button
							variant="default"
							type="button"
							onClick={() => setIsEditing(prev => !prev)}
						>
							{isEditing ? 'Cancel' : `Edit email for ${contact.firstName}`}
						</Button>
					) : null}
				</div>
				{isEditing ? (
					<EditGuestCommunicationForm communication={communication} />
				) : (
					<>
						<div className="grid grid-cols-[auto_1fr]">
							<div className="grid grid-cols-subgrid gap-x-3 col-span-full justify-start align-baseline mb-1">
								<div className="flex items-center gap-2">
									<Mail02Icon className="size-5 text-gray-400" />
									<span className="font-semibold">Subject</span>
								</div>
								<span>
									{communication.subject || communication.template.subject}
								</span>
							</div>
							<div className="grid grid-cols-subgrid gap-x-3 col-span-full justify-start align-baseline mb-1">
								<div className="flex items-center gap-2">
									<SentIcon className="size-5 text-gray-400" />
									<span className="font-semibold">from</span>
								</div>
								<div className="flex items-center overflow-auto">
									{emailAccount?.email ? (
										<>
											<span className="shrink-0">{`${emailAccount.user.firstName} ${emailAccount.user.lastName}`}</span>
											<div className="shrink-0 flex items-center text-sm">
												<ArrowLeft01Icon className="size-4" type="standard" />
												{emailAccount.email}
												<ArrowRight01Icon className="size-4" type="standard" />
											</div>
										</>
									) : (
										<span className="shrink-0 text-destructive">
											Please connect an email account to send emails
										</span>
									)}
								</div>
							</div>
							<div className="grid grid-cols-subgrid gap-x-3 col-span-full justify-start align-baseline mb-1">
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
							<div className="grid grid-cols-subgrid gap-x-3 col-span-full justify-start align-baseline mb-2">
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
													toZonedTime(
														fetcher.data.email?.sentAt ||
															fetcher.data.communication?.sendAt ||
															new Date(),
														event.timezone,
													),
													`MMM d, yyyy 'at' h:mm aaa '${event.timezone}'`,
												)
											: 'now'}
									</Badge>
								) : null}
							</div>
						</div>
						<div className="rounded-lg">
							<iframe
								title="Email Preview"
								srcDoc={previewHtml}
								className="grow shrink-0 mx-auto border rounded-lg bg-white w-full"
								sandbox="allow-same-origin allow-scripts"
								ref={ref}
								onLoad={adjustSize}
							/>
						</div>
					</>
				)}
			</div>
		</div>
	)
}
