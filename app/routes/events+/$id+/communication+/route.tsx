import {invariantResponse} from '@epic-web/invariant'
import {Mail01Icon} from '@hugeicons/react'
import {ReviewStatus} from '@prisma/client'
import {Outlet, redirect, useLocation} from 'react-router'
import {InstagramIcon} from '~/components/icons/instagram_icon'
import {LinkedinIcon} from '~/components/icons/linkedin_icon'
import {SmsIcon} from '~/components/icons/sms_icon'
import {TelegramIcon} from '~/components/icons/telegram_icon'
import {TwitterIcon} from '~/components/icons/twitter_icon'
import {WhatsappIcon} from '~/components/icons/whatsapp_icon'
import {Link} from '~/components/ui/link'
import {ScrollArea} from '~/components/ui/scroll-area'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {cn} from '~/utils/misc/misc'
import {type Route} from './+types/route'

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: 'communication',
	actions: (data: LoaderReturnType) => [
		{
			label: 'Communication summary',
			to: `/events/${data.event.id}/communication/summary`,
		},
	],
}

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
		Icon: WhatsappIcon,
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
	const {client} = await requireUser(request)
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

	return {event, slug}
}

export default function EventCommunicationRoute({
	loaderData,
}: Route.ComponentProps) {
	const {event} = loaderData
	const {pathname, search} = useLocation()

	const routes = [
		{
			title: 'Automated Emails',
			to: `/events/${event.id}/communication/email?commType=automated`,
		},
		{
			title: 'Email Campaigns',
			to: `/events/${event.id}/communication/email?commType=campaign`,
		},
		{
			title: 'Summary',
			to: `/events/${event.id}/communication/summary`,
		},
		{
			title: 'Blast',
			to: `/events/${event.id}/communication/blast`,
		},
	]

	return (
		<div className="flex flex-col">
			<div className="mb-2">
				<h1 className="font-unbounded">Communications</h1>
				<h2 className="text-base font-heading uppercase">
					Manage your event communications
				</h2>
			</div>
			<ScrollArea className="my-2" dir="ltr">
				<div className="w-full flex items-center gap-x-2">
					{routes.map(route => (
						<Link
							key={route.to}
							prefetch="intent"
							to={route.to}
							variant="default"
							className={cn({
								'!bg-accent text-accent-foreground !border-foreground':
									pathname === route.to.split('?')[0] &&
									(!search || route.to.includes(search)),
							})}
						>
							{route.title}
						</Link>
					))}
				</div>
			</ScrollArea>
			<Outlet />
		</div>
	)
}
