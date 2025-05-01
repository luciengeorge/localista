import {invariantResponse} from '@epic-web/invariant'
import {CheckmarkBadge01Icon, Clock01Icon, SentIcon} from '@hugeicons/react'
import mailyStylesheet from '@maily-to/core/style.css?url'
import {
	Relativeness,
	ReviewStatus,
	Rsvp,
	Segmentation,
	TemplateType,
} from '@prisma/client'
import diff from 'arr-diff'
import {format} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {data, Link, Outlet} from 'react-router'
import campaignFormStylesheetUrl from '~/assets/stylesheets/campaigns/form.css?url'
import overrideDialogStylesheet from '~/assets/stylesheets/override-dialog.css?url'
import {Badge} from '~/components/ui/badge'
import {buttonVariants} from '~/components/ui/button'
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from '~/components/ui/card'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useIsMobile} from '~/hooks/use-mobile'
import {scheduleBlastEmailTask} from '~/tasks/schedule-blast-email-task'
import {upsertCommunicationTask} from '~/tasks/upsert-communication-task'
import {
	sendAppsignalError,
	setAppsignalError,
} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {
	calculateTemplateSendAt,
	parseEmailTemplateData,
} from '~/utils/events/campaigns/templates/helpers.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {chunk} from '~/utils/misc/array'
import {cn} from '~/utils/misc/misc'
import {TRIGGER_BATCH_SIZE_LIMIT} from '~/utils/providers/trigger.server'
import type {Route} from './+types/route'

export const links: Route.LinksFunction = () => {
	return [
		{rel: 'stylesheet', href: campaignFormStylesheetUrl},
		{rel: 'stylesheet', href: mailyStylesheet},
		{rel: 'stylesheet', href: overrideDialogStylesheet},
	]
}

export const handle = {
	breadcrumb: 'Blast',
}

export async function loader({request, params}: Route.LoaderArgs) {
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
					sendAt: true,
					days: true,
					timeRelation: true,
					reference: true,
					relativeness: true,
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

	const templates = (
		await prisma.template.findMany({
			where: {eventId, type: TemplateType.BLAST},
			orderBy: {createdAt: 'desc'},
		})
	).map(template => ({
		...template,
		computedSendAt: calculateTemplateSendAt({template, event}),
	}))

	return {event, templates, templateId: params.templateId}
}

export async function action({request, params}: Route.ActionArgs) {
	const {client} = await requireUser(request)
	const formData = await validatePostRequest(request)
	const {id: eventId} = params
	invariantResponse(eventId, 'Event ID is required', {status: 400})
	const event = await prisma.event.findUnique({
		where: {id: eventId, clientId: client.id},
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
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: submission.status === 'error' ? 400 : 200,
				headers: await createToastHeaders({
					status: submission.status,
					title: 'Failed to save template',
					description: 'Please check the form for errors and try again',
				}),
			},
		)
	}

	const {intent, ...templateData} = submission.value
	const guests = await prisma.guest.findMany({
		where: {
			eventId,
			...(templateData.segmentation === Segmentation.ALL
				? {}
				: templateData.segmentation === Segmentation.CHECKED_IN
					? {
							eventCheckIns: {
								some: {},
							},
						}
					: templateData.segmentation === Segmentation.GOING
						? {rsvp: Rsvp.YES}
						: templateData.segmentation === Segmentation.MAYBE
							? {rsvp: Rsvp.MAYBE}
							: templateData.segmentation === Segmentation.NOT_GOING
								? {rsvp: Rsvp.NO}
								: templateData.segmentation === Segmentation.NO_SHOW
									? {
											rsvp: Rsvp.YES,
											eventCheckIns: {
												none: {},
											},
										}
									: templateData.segmentation === Segmentation.WAITLIST
										? {
												event: {
													waitlistEnabledAt: {not: null},
												},
												reviewedAt: null,
												reviewedById: null,
												reviewStatus: ReviewStatus.PENDING,
											}
										: templateData.segmentation === Segmentation.CUSTOM
											? {
													id: {
														in: templateData.guestIds,
													},
												}
											: templateData.segmentation === Segmentation.NO_RSVP
												? {
														rsvp: Rsvp.PENDING,
													}
												: templateData.segmentation === Segmentation.RSVPED
													? {
															rsvp: {not: Rsvp.PENDING},
														}
													: {}),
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

	if (guests.length === 0) {
		return data(
			{
				status: 'error',
				result: submission.reply({
					formErrors: ['No guests match the selected audience'],
				}),
			} as const,
			{
				status: 400,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Error',
					description: 'No guests match the selected audience',
				}),
			},
		)
	}

	try {
		const template = await prisma.template.upsert({
			where: {id: templateData.id || '__new_template__'},
			create: templateData,
			update: templateData,
			select: {
				id: true,
				channel: true,
				type: true,
				blastSentAt: true,
				communications: {
					select: {
						guestId: true,
					},
				},
			},
		})
		const guestIdsToExclude = diff(
			template.communications.map(communication => communication.guestId),
			guests.map(guest => guest.id),
		)
		await prisma.communication.deleteMany({
			where: {
				templateId: template.id,
				guestId: {
					in: guestIdsToExclude,
				},
			},
		})
		if (guests.length > 0) {
			const guestChunks = chunk<(typeof guests)[number]>(
				guests,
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
			if (intent === 'send') {
				await prisma.template.update({
					where: {id: template.id},
					data: {blastSentAt: new Date()},
				})
				try {
					for (const guestChunk of guestChunks) {
						await scheduleBlastEmailTask.batchTrigger(
							guestChunk.map(guest => ({
								payload: {
									eventId,
									guestId: guest.id,
									templateId: template.id,
								},
							})),
						)
					}
				} catch (error) {
					sendAppsignalError(error)
				}
			}
		}
		return await redirectWithToast(
			`/events/${eventId}/communication/blast/${template.id}`,
			{
				status: 'success',
				title: intent === 'send' ? 'Emails are being sent' : 'Templates saved',
				description:
					intent === 'send'
						? 'Your emails will be sent shortly'
						: 'Your template was saved successfully',
			},
		)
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
}

export default function BlastEmail({loaderData}: Route.ComponentProps) {
	const {event, templates, templateId} = loaderData
	const isMobile = useIsMobile()

	return (
		<div>
			<h2>Blast emails</h2>
			<div className={cn('border rounded-xl', {'grid grid-cols-8': !isMobile})}>
				<div className="flex flex-col gap-2 col-span-2 max-sm:border-b sm:border-r p-6">
					<Link
						to={`/events/${event.id}/communication/blast/new`}
						className={cn(buttonVariants({variant: 'default'}))}
					>
						Create blast email
					</Link>

					{templates.map(template => {
						return (
							<Card
								key={template.id}
								className={cn('relative isolate', {
									'border-primary': templateId === template.id,
								})}
							>
								<CardHeader className="!pb-0 !px-3 !pt-3">
									<CardTitle>
										<Link
											to={`/events/${event.id}/communication/blast/${template.id}`}
											className="text-inherit"
											prefetch="intent"
											reloadDocument
										>
											<span className="absolute inset-0" />
											{template.subject}
										</Link>
									</CardTitle>
								</CardHeader>
								<CardContent className="!px-3 !py-0">
									{template.previewText}
								</CardContent>
								<CardFooter className="!p-3 flex justify-end">
									{template.blastSentAt ? (
										<Badge className="gap-2" variant="success">
											<SentIcon className="size-5" />
											{format(
												toZonedTime(template.blastSentAt, event.timezone),
												`MMM d, yyyy 'at' h:mm aaa '${event.timezone}'`,
											)}
										</Badge>
									) : null}
									{template.computedSendAt && !template.blastSentAt ? (
										<Badge className="gap-2">
											<Clock01Icon className="size-5" />
											{template.relativeness === Relativeness.NOW
												? 'now'
												: format(
														toZonedTime(
															template.computedSendAt,
															event.timezone,
														),
														`MMM d, yyyy 'at' h:mm aaa '${event.timezone}'`,
													)}
										</Badge>
									) : null}
								</CardFooter>
								{template.blastSentAt ? (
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
							</Card>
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
