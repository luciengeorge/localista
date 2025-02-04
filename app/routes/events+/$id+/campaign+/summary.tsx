import {H1} from '~/components/h1'

import {invariantResponse} from '@epic-web/invariant'
import {Alert01Icon, Link01Icon, TextFirstlineLeftIcon} from '@hugeicons/react'
import {ReviewStatus} from '@prisma/client'
import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {useLoaderData, useSearchParams} from '@remix-run/react'
import {TriggerAuthContext} from '@trigger.dev/react-hooks'
import {auth} from '@trigger.dev/sdk/v3'
import * as QrCode from 'qrcode'
import {useEffect} from 'react'
import {useSpinDelay} from 'spin-delay'
import {CampaignGuest} from '~/components/campaign_guest'
import {CampaignLaunchProgress} from '~/components/campaign_launch_progress'
import {Form} from '~/components/forms'
import {GuestTemplatePreview} from '~/components/guest_template_preview'
import {LaunchCampaignForm} from '~/components/launch_campaign_form'
import {SearchForm} from '~/components/search_form'
import {Spinner} from '~/components/spinner'
import {Alert, AlertDescription, AlertTitle} from '~/components/ui/alert'
import {Button} from '~/components/ui/button'
import {ScrollArea} from '~/components/ui/scroll-area'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {launchCampaignTask} from '~/tasks/launch_campaign_task'
import {requireUser} from '~/utils/auth.server'
import {upsertCommunication} from '~/utils/communication.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {useIsPending} from '~/utils/misc'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: 'summary',
}

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => (match.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: `${data?.event ? 'Campaign for  ' + data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? 'Campaign for  ' + data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}/campaign/summary`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {user, client} = await requireUser(request)
	const eventId = params.id
	const url = new URL(request.url)
	const guestId = url.searchParams.get('guestId')
	const override = url.searchParams.get('override') === '1'
	const accessToken = url.searchParams.get('accessToken')
	const runId = url.searchParams.get('runId')
	invariantResponse(eventId, 'No event id provided', {status: 400})

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			...(user.admin ? {} : {clientId: client.id}),
			cancelledAt: null,
		},
		select: {
			id: true,
			campaignSentAt: true,
			title: true,
			description: true,
			startDate: true,
			endDate: true,
			externalLandingPageUrl: true,
			address: {
				select: {
					street: true,
					street2: true,
					postalCode: true,
					city: true,
					country: true,
					state: true,
				},
			},
			client: {
				select: {
					id: true,
					slug: true,
					defaultEmailAccount: {
						select: {
							id: true,
							email: true,
							user: {select: {firstName: true, lastName: true}},
						},
					},
				},
			},
			templates: {
				select: {
					id: true,
				},
			},
			guests: {
				select: {
					id: true,
					channel: true,
					rsvp: true,
					token: true,
					communications: {select: {id: true}, where: {NOT: {messageId: null}}},
					contact: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
							image: {
								select: {
									id: true,
									variants: {
										select: {
											url: true,
										},
										take: 1,
									},
								},
							},
						},
					},
				},
				where: {
					OR: [
						{
							event: {waitlistEnabledAt: {not: null}},
							reviewStatus: ReviewStatus.APPROVED,
						},
						{event: {waitlistEnabledAt: null}},
					],
				},
				orderBy: [
					{
						contact: {
							firstName: 'asc',
						},
					},
					{
						contact: {
							lastName: 'asc',
						},
					},
				],
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	if (event.guests.length === 0) {
		throw await redirectWithToast(`/events/${event.id}/guests`, {
			status: 'info',
			title: 'No guests found',
			description: 'Add guests to your event before creating a campaign',
		})
	}

	if (event.templates.length === 0) {
		throw await redirectWithToast(`/events/${event.id}/campaign`, {
			status: 'info',
			title: 'No templates found',
			description: 'Create a template before creating a campaign',
		})
	}

	// if (!guestId && !override && event.guests[0]) {
	// 	const searchParams = new URLSearchParams({
	// 		guestId: event.guests[0].id,
	// 	})
	// 	if (accessToken && runId) {
	// 		searchParams.set('accessToken', accessToken)
	// 		searchParams.set('runId', runId)
	// 	}
	// 	const redirectUrl = [
	// 		`/events/${eventId}/campaign/summary`,
	// 		searchParams.toString(),
	// 	].join('?')
	// 	throw redirect(redirectUrl)
	// }

	const emailAccount =
		event.client.defaultEmailAccount ||
		(await prisma.emailAccount.findUnique({
			where: {userId: user.id},
			select: {
				id: true,
				email: true,
				user: {select: {firstName: true, lastName: true}},
			},
		}))

	const selectedGuest = guestId
		? event.guests.find(guest => guest.id === guestId)
		: null
	const qrCodeUrl = selectedGuest
		? await QrCode.toDataURL(selectedGuest.id)
		: null
	const guestCommunications = selectedGuest?.id
		? await prisma.communication.count({
				where: {guestId: selectedGuest.id},
			})
		: 0

	if (selectedGuest?.id && guestCommunications !== event.templates.length) {
		await Promise.all(
			event.templates.map(template =>
				upsertCommunication({
					guestId: selectedGuest.id,
					templateId: template.id,
				}),
			),
		)
	}

	const communications = selectedGuest?.id
		? prisma.communication
				.findMany({
					where: {
						guestId: selectedGuest.id,
					},
					select: {
						id: true,
						channel: true,
						messageId: true,
						body: true,
						rawBody: true,
						subject: true,
						previewText: true,
						template: {
							select: {
								id: true,
								channel: true,
								body: true,
								rawBody: true,
								subject: true,
								previewText: true,
								type: true,
							},
						},
					},
					orderBy: {template: {type: 'asc'}},
				})
				.then(res => res)
		: []
	const selectedContact = selectedGuest?.id
		? prisma.contact
				.findUnique({
					where: {id: selectedGuest.contact.id},
					select: {
						email: true,
						firstName: true,
						lastName: true,
						instagramHandle: true,
						phone: true,
						preferredCommunicationChannel: true,
						contactCustomFields: {
							select: {
								id: true,
								data: true,
								customField: {
									select: {
										id: true,
										name: true,
										datatype: true,
										defaultData: true,
									},
								},
							},
						},
						image: {
							select: {
								id: true,
								variants: {
									select: {
										url: true,
									},
									take: 1,
								},
							},
						},
						contactTags: {
							select: {
								id: true,
								tag: {
									select: {
										name: true,
									},
								},
							},
						},
					},
				})
				.then(res => res)
		: null

	return {
		event,
		emailAccount,
		user,
		communications,
		selectedGuest,
		qrCodeUrl,
		selectedContact,
		accessToken,
		runId,
	}
}

export async function action({request, params}: ActionFunctionArgs) {
	const {
		user,
		client: {id: clientId},
	} = await requireUser(request)
	await validatePostRequest(request)

	const eventId = params.id
	invariantResponse(eventId, 'No event id provided', {status: 400})

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			campaignSentAt: null,
			cancelledAt: null,
			...(user.admin ? {} : {clientId}),
		},
		select: {
			id: true,
			client: {
				select: {
					id: true,
					defaultEmailAccount: {
						select: {
							id: true,
							email: true,
							user: {select: {firstName: true, lastName: true}},
						},
					},
				},
			},
		},
	})
	invariantResponse(event, 'You are not authorized', {status: 401})

	const emailAccount =
		event.client.defaultEmailAccount ||
		(await prisma.emailAccount.findUnique({
			where: {
				userId: user.id,
			},
			select: {id: true},
		}))
	if (!emailAccount?.id) {
		return data({status: 'error', error: 'No email account found'} as const, {
			status: 400,
			headers: await createToastHeaders({
				title: 'No email account found',
				description: 'Please connect an email account to launch the campaign',
				status: 'error',
			}),
		})
	}

	await prisma.event.update({
		where: {id: eventId},
		data: {
			campaignSentAt: new Date(),
		},
	})

	const result = await launchCampaignTask.trigger({
		eventId,
		userId: user.id,
	})
	const accessToken = await auth.createPublicToken({
		scopes: {read: {runs: [result.id]}},
	})

	throw await redirectWithToast(
		`/events/${eventId}/campaign/summary?accessToken=${accessToken}&runId=${result.id}`,
		{
			title: 'Campaign launched',
			description: 'The campaign has been launched',
			status: 'success',
		},
	)
}

export default function Campaign() {
	const {event, selectedGuest, emailAccount, accessToken, runId} =
		useLoaderData<typeof loader>()
	const [, setSearchParams] = useSearchParams()
	const formAction = '/auth/email'
	const isPending = useIsPending({formAction})
	const isLoading = useSpinDelay(isPending)

	useEffect(() => {
		const handleEscape = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				setSearchParams(prev => {
					prev.delete('guestId')
					prev.set('override', '1')
					return prev
				})
			}
		}
		window.addEventListener('keydown', handleEscape)
		return () => window.removeEventListener('keydown', handleEscape)
	}, [setSearchParams])

	return (
		<div className="flex flex-col grow gap-3 overflow-hidden relative">
			{accessToken && runId ? (
				<TriggerAuthContext.Provider value={{accessToken}}>
					<CampaignLaunchProgress runId={runId} />
				</TriggerAuthContext.Provider>
			) : null}
			<div className="flex items-center justify-between">
				<H1>Review the campaign</H1>
				<div className="flex items-center justify-end gap-3">
					{emailAccount?.email ? (
						<LaunchCampaignForm event={event} emailAccount={emailAccount} />
					) : (
						<Tooltip>
							<TooltipTrigger asChild>
								<Form method="POST" action={formAction}>
									<input
										type="hidden"
										name="redirectTo"
										value={`/events/${event.id}/campaign/summary`}
									/>
									<Button type="submit" className="w-full" disabled={isPending}>
										<span className="inline-flex items-center gap-1.5">
											Connect account <Link01Icon className="size-4" />
										</span>
										<Spinner active={isLoading} />
									</Button>
								</Form>
							</TooltipTrigger>
							<TooltipContent className="max-w-40 text-center">
								Connect an email account to launch the campaign
							</TooltipContent>
						</Tooltip>
					)}
				</div>
			</div>
			{emailAccount?.email ? null : (
				<Alert variant="warning">
					<Alert01Icon className="size-4" />
					<AlertTitle>No email account connected</AlertTitle>
					<AlertDescription>
						Connect an email account to launch the campaign
					</AlertDescription>
				</Alert>
			)}
			<div className="grid grid-cols-8 grow border rounded-lg">
				<div className="hidden lg:block lg:col-span-2 space-y-1 max-h-full p-2 bg-accent rounded-l-md border-r bg-white">
					<div className="p-4">
						<SearchForm />
					</div>
					<ScrollArea className="h-screen">
						<div className="flex flex-col gap-2 p-4 pt-0">
							{event?.guests.map(guest => (
								<CampaignGuest key={guest.id} guest={guest} />
							))}
						</div>
					</ScrollArea>
				</div>

				<div className="col-span-8 lg:col-span-6 bg-secondary-50 rounded-t-lg overflow-scroll flex flex-col gap-10">
					{selectedGuest ? (
						<GuestTemplatePreview />
					) : (
						<>
							<div className="hidden lg:flex flex-col items-center justify-center h-full gap-10 py-10">
								<h4>Select a guest to preview the messages you'll send</h4>
								<TextFirstlineLeftIcon className="size-20 text-muted" />
							</div>
							<ul className="lg:hidden space-y-1 overflow-y-scroll max-h-full p-2 bg-accent rounded-l-md">
								{event?.guests.map(guest => (
									<CampaignGuest key={guest.id} guest={guest} />
								))}
							</ul>
						</>
					)}
				</div>
				{/* <div className="hidden lg:block col-span-0 lg:col-span-1 bg-accent rounded-r-md p-4">
					<SelectedCampaignGuest />
				</div> */}
			</div>
		</div>
	)
}
