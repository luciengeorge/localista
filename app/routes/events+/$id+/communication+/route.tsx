import {InstagramIcon} from '@/components/icons/instagram_icon'
import {LinkedinIcon} from '@/components/icons/linkedin_icon'
import {SmsIcon} from '@/components/icons/sms_icon'
import {TelegramIcon} from '@/components/icons/telegram_icon'
import {TwitterIcon} from '@/components/icons/twitter_icon'
import {Link} from '@/components/ui/link'
import {ScrollArea} from '@/components/ui/scroll-area'
import {requireUser} from '@/utils/auth/auth.server'
import {prisma} from '@/utils/data/db.server'
import {cn} from '@/utils/misc/misc'
import {invariantResponse} from '@epic-web/invariant'
import {AlertCircleIcon, Link01Icon, Mail01Icon} from '@hugeicons/react'
import {ReviewStatus} from '@prisma/client'
import {Outlet, redirect, useLocation} from 'react-router'
import {type Route} from './+types/route'

import {Form} from '@/components/forms'
import WhatsAppIcon from '@/components/icons/whatsapp-icon'
import {LaunchCampaignForm} from '@/components/launch_campaign_form'
import {Spinner} from '@/components/spinner'
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert'
import {Button} from '@/components/ui/button'
import {Tooltip, TooltipContent, TooltipTrigger} from '@/components/ui/tooltip'
import {useIsPending} from '@/hooks/use-is-pending'
import {isAccountValid} from '@/utils/communication/email-engine/helpers.server'
import {useSpinDelay} from 'spin-delay'

export const channels = [
	{
		handle: 'email',
		name: 'Email',
		Icon: Mail01Icon,
	},
	{
		handle: 'instagram',
		name: 'Instagram DM',
		Icon: InstagramIcon,
	},
	{
		handle: 'whatsapp',
		name: 'WhatsApp',
		Icon: WhatsAppIcon,
	},
	{
		handle: 'linkedin',
		name: 'LinkedIn',
		Icon: LinkedinIcon,
	},
	{
		handle: 'telegram',
		name: 'Telegram',
		Icon: TelegramIcon,
	},
	{
		handle: 'twitter',
		name: 'Twitter',
		Icon: TwitterIcon,
	},
	{
		handle: 'sms',
		name: 'SMS',
		Icon: SmsIcon,
	},
]

export const meta: Route.MetaFunction = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => (match?.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				!['og:title', 'og:url'].includes(meta.name as string),
		)

	return [
		...parentMeta,
		{
			title: `${data?.event ? 'Templates for  ' + data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? 'Templates for  ' + data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.event.id}/templates`,
		},
	]
}

export async function loader({request, params}: Route.LoaderArgs) {
	const {user, client} = await requireUser(request)
	const eventId = params.id
	const slug = params.slug
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const url = new URL(request.url)

	if (
		url.pathname.endsWith('/communication') ||
		url.pathname.endsWith('/communication/')
	) {
		throw redirect(`/events/${eventId}/communication/email`)
	}

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			clientId: client.id,
			cancelledAt: null,
		},
		select: {
			id: true,
			title: true,
			cancelledAt: true,
			campaignSentAt: true,
			client: {
				select: {
					defaultEmailAccount: true,
				},
			},
			type: true,
			_count: {
				select: {
					guests: {
						where: {
							OR: [
								{
									event: {waitlistEnabledAt: {not: null}},
									reviewStatus: ReviewStatus.APPROVED,
								},
								{event: {waitlistEnabledAt: null}},
							],
						},
					},
				},
			},
			waitlistEnabledAt: true,
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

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

	return {event, slug, emailAccount, isEmailAccountValid}
}

export default function EventCommunicationRoute({
	loaderData,
}: Route.ComponentProps) {
	const {event, emailAccount, isEmailAccountValid} = loaderData
	const {pathname, search} = useLocation()
	const formAction = '/auth/email'
	const isPending = useIsPending({formAction})
	const isLoading = useSpinDelay(isPending)
	const guestCount = event._count.guests

	const routes = [
		{
			title: 'Summary',
			to: `/events/${event.id}/communication/summary`,
		},
		{
			title: 'Automated Emails',
			to: `/events/${event.id}/communication/email?commType=automated`,
		},
		{
			title: 'Email Campaigns',
			to: `/events/${event.id}/communication/email?commType=campaign`,
		},
		{
			title: 'Blast',
			to: `/events/${event.id}/communication/blast`,
		},
	]

	return (
		<div className="flex flex-col">
			<div className="mb-2 flex flex-col items-start sm:flex-row sm:justify-between">
				<div>
					<h1 className="font-unbounded">Communications</h1>
					<h2 className="font-heading text-sm normal-case">
						Manage your event communications
					</h2>
				</div>
				{pathname === `/events/${event.id}/communication/summary` ? (
					<LaunchCampaignForm
						event={event}
						guestCount={guestCount}
						emailAccount={emailAccount}
						isEmailAccountValid={isEmailAccountValid}
					/>
				) : (
					<Link
						variant="primary"
						size="default"
						to={`/events/${event.id}/communication/summary`}
					>
						Go to summary
					</Link>
				)}
			</div>
			<div className="mt-4 flex flex-col gap-y-2">
				{!emailAccount?.email || !isEmailAccountValid ? (
					<Alert variant="destructive">
						<AlertCircleIcon className="size-4" />
						<AlertTitle>
							{!emailAccount?.email ? 'Connect' : 'Reconnect'} your email
							account
						</AlertTitle>
						<AlertDescription className="flex flex-col md:flex-row md:items-center md:justify-between">
							{!emailAccount?.email
								? 'Connect an email account to launch the campaign'
								: `Your email account (${emailAccount.email}) is no longer valid. Please
						reconnect it to continue.`}
							<Tooltip>
								<TooltipTrigger asChild>
									<Form method="POST" action={formAction}>
										<input
											type="hidden"
											name="redirectTo"
											value={`/events/${event.id}/communication/summary`}
										/>
										<Button
											type="submit"
											disabled={isPending}
											variant="destructive"
										>
											<span className="inline-flex items-center gap-1.5">
												{emailAccount?.email ? 'Reconnect' : 'Connect'} account{' '}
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
				) : null}
				{guestCount === 0 ? (
					<Alert variant="warning">
						<AlertCircleIcon className="size-4" />
						<AlertTitle>No guests added</AlertTitle>
						<AlertDescription>
							Add guests to launch the campaign
						</AlertDescription>
					</Alert>
				) : null}
			</div>
			<ScrollArea className="mt-4" dir="ltr">
				<div className="flex w-full items-center gap-x-2">
					{routes.map(route => (
						<Link
							key={route.to}
							prefetch="intent"
							to={route.to}
							variant="default-rounded"
							className={cn({
								'!border-foreground !bg-accent text-accent-foreground': (
									pathname + search
								).includes(route.to),
							})}
						>
							{route.title}
						</Link>
					))}
				</div>
			</ScrollArea>
			<div className="mt-4 h-[85dvh]">
				<Outlet />
			</div>
		</div>
	)
}
