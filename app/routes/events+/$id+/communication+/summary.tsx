import {invariantResponse} from '@epic-web/invariant'
import {
	AlertCircleIcon,
	Link01Icon,
	MailOpen01Icon,
	TextFirstlineLeftIcon,
	UserGroupIcon,
} from '@hugeicons/react'
import {ReviewStatus} from '@prisma/client'
import {
	type ActionFunctionArgs,
	data,
	type LoaderFunctionArgs,
	type MetaFunction,
} from '@remix-run/node'
import {Outlet, useLoaderData, useParams} from '@remix-run/react'
import {TriggerAuthContext} from '@trigger.dev/react-hooks'
import {auth} from '@trigger.dev/sdk/v3'
import {useSpinDelay} from 'spin-delay'
import {CampaignGuest} from '~/components/campaign_guest'
import {CampaignLaunchProgress} from '~/components/campaign_launch_progress'
import {EmptyState} from '~/components/empty-state'
import {Form} from '~/components/forms'
import {LaunchCampaignForm} from '~/components/launch_campaign_form'
import {SearchForm} from '~/components/search_form'
import {Spinner} from '~/components/spinner'
import {Alert, AlertDescription, AlertTitle} from '~/components/ui/alert'
import {Button} from '~/components/ui/button'
import {H1} from '~/components/ui/heading'
import {ScrollArea} from '~/components/ui/scroll-area'
import {Tooltip, TooltipContent, TooltipTrigger} from '~/components/ui/tooltip'
import {useIsPending} from '~/hooks/use-is-pending'
import {launchCampaignTask} from '~/tasks/launch_campaign_task'
import {requireUser} from '~/utils/auth/auth.server'
import {isAccountValid} from '~/utils/communication/email-engine/helpers.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {validatePostRequest} from '~/utils/forms/forms.server'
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
			content: `https://app.localista.ai/events/${data?.event.id}/communication/summary`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {user, client} = await requireUser(request)
	const eventId = params.id
	const url = new URL(request.url)
	const accessToken = url.searchParams.get('accessToken')
	const runId = url.searchParams.get('runId')
	const searchQuery = url.searchParams.get('q')
	const search = searchQuery
		?.trim()
		.replace(/(\s+|\W+)/g, ' ')
		.split(/\s+/)
		.filter(Boolean)
		.join(' & ')
	invariantResponse(eventId, 'No event id provided', {status: 400})

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			clientId: client.id,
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
							accountId: true,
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
					communications: {
						select: {id: true},
						where: {
							NOT: {messageId: null},
						},
					},
					contact: {
						select: {
							id: true,
							email: true,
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
							...(search
								? {
										contact: {
											OR: [
												{firstName: {search, mode: 'insensitive'}},
												{lastName: {search, mode: 'insensitive'}},
												{email: {search, mode: 'insensitive'}},
											],
										},
									}
								: {}),
						},
						{
							event: {waitlistEnabledAt: null},
							...(search
								? {
										contact: {
											OR: [
												{firstName: {search, mode: 'insensitive'}},
												{lastName: {search, mode: 'insensitive'}},
												{email: {search, mode: 'insensitive'}},
											],
										},
									}
								: {}),
						},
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

	if (event.guests.length === 0 && !search) {
		throw await redirectWithToast(`/events/${event.id}/guests`, {
			status: 'info',
			title: 'No guests found',
			description: 'Add guests to your event before creating a campaign',
		})
	}

	if (event.templates.length === 0) {
		throw await redirectWithToast(`/events/${event.id}/communication`, {
			status: 'info',
			title: 'No templates found',
			description: 'Create a template before creating a campaign',
		})
	}

	const emailAccount =
		event.client.defaultEmailAccount ||
		(await prisma.emailAccount.findUnique({
			where: {userId: user.id},
			select: {
				id: true,
				email: true,
				user: {select: {firstName: true, lastName: true}},
				accountId: true,
			},
		}))
	const isEmailAccountValid = await isAccountValid(emailAccount?.accountId)

	return {
		event,
		emailAccount,
		user,
		accessToken,
		runId,
		isEmailAccountValid,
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
			clientId,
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

	const result = await launchCampaignTask.trigger({eventId})
	const accessToken = await auth.createPublicToken({
		scopes: {read: {runs: [result.id]}},
	})

	throw await redirectWithToast(
		`/events/${eventId}/communication/summary?accessToken=${accessToken}&runId=${result.id}`,
		{
			title: 'Campaign launched',
			description: 'The campaign has been launched',
			status: 'success',
		},
	)
}

export default function Campaign() {
	const {event, emailAccount, accessToken, runId, isEmailAccountValid} =
		useLoaderData<typeof loader>()
	const {guestId} = useParams()
	const formAction = '/auth/email'
	const isPending = useIsPending({formAction})
	const isLoading = useSpinDelay(isPending)

	return (
		<div className="flex flex-col grow gap-3 overflow-hidden max-h-full relative">
			{accessToken && runId ? (
				<TriggerAuthContext.Provider value={{accessToken}}>
					<CampaignLaunchProgress runId={runId} />
				</TriggerAuthContext.Provider>
			) : null}
			<div className="flex items-center justify-between">
				<H1 className="mb-0">Communication summary</H1>
				<div className="flex items-center justify-end gap-3">
					{emailAccount?.email && isEmailAccountValid ? (
						<LaunchCampaignForm event={event} emailAccount={emailAccount} />
					) : (
						<Tooltip>
							<TooltipTrigger asChild>
								<Form method="POST" action={formAction}>
									<input
										type="hidden"
										name="redirectTo"
										value={`/events/${event.id}/communication/summary`}
									/>
									<Button type="submit" className="w-full" disabled={isPending}>
										<span className="inline-flex items-center gap-1.5">
											{emailAccount ? 'Reconnect' : 'Connect'} account{' '}
											<Link01Icon className="size-4" />
										</span>
										<Spinner active={isLoading} />
									</Button>
								</Form>
							</TooltipTrigger>
							<TooltipContent className="max-w-40 text-center">
								{emailAccount ? 'Reconnect' : 'Connect'} an email account to
								launch the campaign
							</TooltipContent>
						</Tooltip>
					)}
				</div>
			</div>
			{emailAccount?.email && !isEmailAccountValid ? (
				<Alert variant="destructive">
					<AlertCircleIcon className="size-4" />
					<AlertTitle>Reconnect your email account</AlertTitle>
					<AlertDescription>
						Your email account is no longer valid. Please reconnect it to
						continue.
					</AlertDescription>
				</Alert>
			) : !emailAccount?.email ? (
				<Alert variant="warning">
					<AlertCircleIcon className="size-4" />
					<AlertTitle>No email account connected</AlertTitle>
					<AlertDescription>
						Connect an email account to launch the campaign
					</AlertDescription>
				</Alert>
			) : (
				<Alert variant="warning">
					<AlertCircleIcon className="w-4 h-auto aspect-square" />
					<AlertTitle>Warning</AlertTitle>
					<AlertDescription>
						Guests added after the campaign launch will only receive
						communications scheduled from that point forward
					</AlertDescription>
				</Alert>
			)}
			<div className="grid grid-cols-8 grid-flow-row auto-rows-min h-min border rounded-lg">
				<div className="hidden lg:flex lg:flex-col lg:col-span-2 p-2 bg-accent rounded-l-md border-r bg-white">
					<div className="p-4">
						<SearchForm />
					</div>
					{event?.guests.length === 0 && (
						<div className="flex flex-col gap-2 p-4 pt-0">
							<EmptyState
								className="p-2"
								title="No guests found"
								description="Add guests to your event before creating a campaign"
								icons={[UserGroupIcon]}
							/>
						</div>
					)}
					<ScrollArea className="h-[calc(100dvh-364px)] grow">
						<div className="flex flex-col gap-2 p-4 pt-0">
							{event?.guests.map(guest => (
								<CampaignGuest
									key={guest.id}
									guest={guest}
									eventId={event.id}
								/>
							))}
						</div>
					</ScrollArea>
				</div>

				<div className="col-span-8 lg:col-span-6 bg-secondary-50 rounded-t-lg overflow-scroll flex flex-col gap-2">
					<Outlet />
					{guestId ? null : (
						<>
							<div className="hidden lg:flex flex-col items-center justify-start h-full gap-10 py-10">
								<EmptyState
									title="Preview messages"
									description="Select a guest to preview the messages you'll be sending"
									icons={[TextFirstlineLeftIcon, MailOpen01Icon, UserGroupIcon]}
								/>
							</div>
							<div className="p-2">
								<SearchForm id="search-form-mobile" />
							</div>
							{event?.guests.length === 0 && (
								<div className="flex flex-col gap-2 p-4 pt-0">
									<EmptyState
										className="py-2"
										title="No guests found"
										description="Add guests to your event before creating a campaign"
										icons={[UserGroupIcon]}
									/>
								</div>
							)}
							<ul className="lg:hidden space-y-1 overflow-y-scroll max-h-full p-2 bg-accent rounded-l-md">
								{event?.guests.map(guest => (
									<CampaignGuest
										key={guest.id}
										guest={guest}
										eventId={event.id}
									/>
								))}
							</ul>
						</>
					)}
				</div>
			</div>
		</div>
	)
}
