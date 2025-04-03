import {invariantResponse} from '@epic-web/invariant'
import {CheckmarkBadge01Icon, PlusSignIcon} from '@hugeicons/react'
import {
	type Event,
	Reference,
	Relativeness,
	ReviewStatus,
	Rsvp,
	Segmentation,
	type Template,
	TemplateType,
	TimeRelation,
} from '@prisma/client'
import {
	type ActionFunctionArgs,
	data,
	type LinksFunction,
	type LoaderFunctionArgs,
} from '@remix-run/node'
import {Outlet, useLoaderData, useLocation} from '@remix-run/react'
import {add, sub} from 'date-fns'
import campaignFormStylesheetUrl from '~/assets/stylesheets/campaigns/form.css?url'
import {H2} from '~/components/ui/heading'
import {Link} from '~/components/ui/link'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useIsMobile} from '~/hooks/use-mobile'
import {upsertCommunicationTask} from '~/tasks/upsert_communication_task'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {formatDateTime} from '~/utils/date-time/date-time'
import {parseEmailTemplateData} from '~/utils/events/campaigns/templates/helpers.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {chunk} from '~/utils/misc/array'
import {cn} from '~/utils/misc/misc'
import {TRIGGER_BATCH_SIZE_LIMIT} from '~/utils/providers/trigger.server'
import {getData} from '~/utils/web-http/response.server'

export const links: LinksFunction = () => {
	return [{rel: 'stylesheet', href: campaignFormStylesheetUrl}]
}

export const handle = {
	breadcrumb: 'Blast',
}

export async function loader({request, params}: LoaderFunctionArgs) {
	await requireUser(request)
	const {id: eventId} = params
	invariantResponse(eventId, 'Event ID is required')
	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {
			id: true,
			title: true,
			description: true,
			startDate: true,
			endDate: true,
			timezone: true,
			externalLandingPageUrl: true,
			waitlistEnabledAt: true,
			templates: {
				select: {
					type: true,
				},
			},
			image: {
				select: {
					variants: {
						select: {
							url: true,
						},
						take: 1,
					},
				},
			},
			address: {
				select: {
					street: true,
					street2: true,
					city: true,
					state: true,
					postalCode: true,
					country: true,
				},
			},
			client: {
				select: {
					slug: true,
					defaultEmailAccount: {
						select: {
							id: true,
							email: true,
							accountId: true,
							user: {
								select: {
									firstName: true,
									lastName: true,
								},
							},
						},
					},
					customFields: {
						select: {
							id: true,
							name: true,
							defaultData: true,
							datatype: true,
						},
					},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	function getSendAt(
		template: Pick<
			Template,
			| 'sendAt'
			| 'relativeness'
			| 'reference'
			| 'timeRelation'
			| 'days'
			| 'createdAt'
		>,
		ev: Pick<Event, 'startDate' | 'endDate'>,
	) {
		const {
			sendAt: rawSendAt,
			relativeness,
			reference,
			timeRelation,
			days,
			createdAt,
		} = template
		let sendAt = null
		if (relativeness === Relativeness.ON && rawSendAt) {
			sendAt = rawSendAt
		} else if (relativeness === Relativeness.NOW) {
			sendAt = createdAt
		} else if (relativeness === Relativeness.IN && days) {
			let baseDate
			if (reference === Reference.EVENT_START) {
				baseDate = ev.startDate
			} else if (reference === Reference.EVENT_END) {
				baseDate = ev.endDate
			}
			if (baseDate && timeRelation === TimeRelation.BEFORE) {
				sendAt = sub(baseDate, {days})
			} else if (baseDate && timeRelation === TimeRelation.AFTER) {
				sendAt = add(baseDate, {days})
			}
		}

		return sendAt
	}

	const templates = (
		await prisma.template.findMany({
			where: {eventId, type: TemplateType.BLAST},
			orderBy: {createdAt: 'desc'},
		})
	).map(t => ({...t, computedSendAt: getSendAt(t, event)}))

	return {event, templates, templateId: params.templateId}
}

export async function action({request, params}: ActionFunctionArgs) {
	const formData = await validatePostRequest(request)
	const {id: eventId} = params
	invariantResponse(eventId, 'Event ID is required', {status: 400})
	const event = await prisma.event.findUnique({
		where: {id: eventId},
		select: {
			id: true,
			timezone: true,
			startDate: true,
			endDate: true,
			templates: {
				select: {
					type: true,
					sendAt: true,
					days: true,
					timeRelation: true,
					reference: true,
					relativeness: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})
	const submission = await parseEmailTemplateData(formData, event)

	if (submission.status !== 'success') {
		console.log(submission.reply())
		return await getData({
			status: 'error',
			statusCode: 400,
			result: submission.reply(),
			toast: {
				description: 'There was an error creating your one time email',
			},
		})
	}

	const templateData = submission.value
	const guests = await prisma.guest.findMany({
		where: {
			eventId,
		},
		select: {
			id: true,
			channel: true,
			eventCheckIns: {
				select: {
					id: true,
				},
			},
			rsvp: true,
			reviewStatus: true,
		},
	})

	try {
		const highestBlastIndex = await prisma.template.findFirst({
			where: {
				eventId: templateData.eventId,
				channel: templateData.channel,
				blastIndex: {not: null},
				type: 'BLAST',
			},
			orderBy: {
				blastIndex: 'desc',
			},
			select: {
				blastIndex: true,
			},
		})

		const nextBlastIndex = highestBlastIndex
			? highestBlastIndex.blastIndex! + 1
			: 1

		const template = await prisma.template.upsert({
			where: {id: templateData.id || '__new_template__'},
			create: {...templateData, blastIndex: nextBlastIndex},
			update: templateData,
			select: {
				id: true,
				channel: true,
				type: true,
			},
		})

		type guestType = (typeof guests)[number]
		const segmentation = templateData.segmentation || Segmentation.ALL
		function filterGuestsBySegmentation(
			guests: guestType[],
			segmentation: Segmentation,
		) {
			switch (segmentation) {
				case Segmentation.ALL:
					return guests
				case Segmentation.CHECKED_IN:
					return guests.filter(guest => guest.eventCheckIns.length > 0)

				case Segmentation.NO_SHOW:
					return guests.filter(
						guest =>
							guest.eventCheckIns.length === 0 && guest.rsvp === Rsvp.YES,
					)

				case Segmentation.WAITLIST:
					return guests.filter(
						guest => guest.reviewStatus === ReviewStatus.PENDING,
					)

				case Segmentation.GOING:
					return guests.filter(guest => guest.rsvp === Rsvp.YES)

				case Segmentation.NOT_GOING:
					return guests.filter(guest => guest.rsvp === Rsvp.NO)

				case Segmentation.MAYBE:
					return guests.filter(guest => guest.rsvp === Rsvp.MAYBE)
			}
		}
		const filteredGuests = filterGuestsBySegmentation(guests, segmentation)

		if (filteredGuests.length > 0) {
			const guestChunks = chunk<(typeof filteredGuests)[number]>(
				filteredGuests,
				TRIGGER_BATCH_SIZE_LIMIT,
			)
			for (const guestChunk of guestChunks) {
				await upsertCommunicationTask.batchTrigger(
					guestChunk
						.filter(guest => guest.channel === template.channel)
						.map(guest => ({
							payload: {
								guestId: guest.id,
								templateId: template.id,
							},
						})),
				)
			}
		}
	} catch (e) {
		setAppsignalError(e)
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: 400,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Error',
					description: 'Failed to save template',
				}),
			},
		)
	}

	return data({status: 'success', result: submission.value} as const, {
		status: 201,
		headers: await createToastHeaders({
			status: 'success',
			title: 'Templates saved',
			description: 'Your template was saved successfully',
		}),
	})
}

export default function BlastEmail() {
	const {event, templates, templateId} = useLoaderData<typeof loader>()
	const isMobile = useIsMobile()
	const location = useLocation()

	return (
		<div>
			<H2>One-time emails</H2>
			<div className={cn('border rounded-xl', {'grid grid-cols-8': !isMobile})}>
				<div className="flex flex-col gap-2 col-span-2 max-sm:border-b sm:border-r p-6">
					<Link
						to={`/events/${event.id}/communication/blast/new`}
						variant="default"
						className={cn(
							'flex items-center justify-center p-3 hover:shadow-md shadow-primary/20',
							{
								'!border-primary': location.pathname.includes('/new'),
							},
						)}
					>
						<PlusSignIcon className="size-6" />
						New
					</Link>
					{templates.map(t => {
						const sent =
							!!t.computedSendAt &&
							new Date().getTime() > t.computedSendAt.getTime()
						return (
							<Link
								key={t.id}
								to={`/events/${event.id}/communication/blast/${t.id}`}
								className={cn(
									'relative flex flex-col justify-between p-3 border w-full',
									{
										'border-primary': templateId === t.id,
									},
								)}
							>
								{sent ? (
									<Tooltip>
										<TooltipTrigger asChild>
											<CheckmarkBadge01Icon
												className="size-6 text-emerald-600 absolute top-3 right-3"
												variant="solid"
											/>
										</TooltipTrigger>
										<TooltipContent>This email has been sent</TooltipContent>
									</Tooltip>
								) : null}

								<div>
									<span className="font-semibold">{t.subject}</span>
								</div>
								{t.computedSendAt ? (
									<span className="flex flex-col items-center text-xs text-muted-foreground">
										<span className="text-inherit !font-bold">
											{sent ? 'Sent at' : 'Scheduled for'}
										</span>
										<span className="text-inherit">
											{formatDateTime(t.computedSendAt)}
										</span>
									</span>
								) : null}
							</Link>
						)
					})}
				</div>
				<div className={cn('col-span-6 p-6')}>
					<div className="col-span-1 lg:col-span-5 lg:col-start-2">
						<Outlet />
					</div>
				</div>
			</div>
		</div>
	)
}
