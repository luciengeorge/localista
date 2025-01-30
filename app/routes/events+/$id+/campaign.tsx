import {invariantResponse} from '@epic-web/invariant'
import {Mail01Icon} from '@hugeicons/react'
import {ReviewStatus} from '@prisma/client'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {Outlet, redirect, useLoaderData} from '@remix-run/react'
import {EventFloatingMenu} from '~/components/event_floating_menu'
import {InstagramIcon} from '~/components/icons/instagram_icon'
import {LinkedinIcon} from '~/components/icons/linkedin_icon'
import {SmsIcon} from '~/components/icons/sms_icon'
import {TelegramIcon} from '~/components/icons/telegram_icon'
import {TwitterIcon} from '~/components/icons/twitter_icon'
import {WhatsappIcon} from '~/components/icons/whatsapp_icon'
import {} from '~/components/main_layout'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'

type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export const handle = {
	breadcrumb: 'campaign',
	actions: (data: LoaderReturnType) => [
		{
			label: 'Campaign summary',
			to: `/events/${data.event.id}/campaign/summary`,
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

export async function loader({request, params}: LoaderFunctionArgs) {
	const {user, client} = await requireUser(request)
	const eventId = params.id
	const slug = params.slug
	invariantResponse(eventId, 'Event ID is required', {status: 400})

	const url = new URL(request.url)

	if (
		url.pathname.endsWith('/campaign') ||
		url.pathname.endsWith('/campaign/')
	) {
		throw redirect(`/events/${eventId}/campaign/email`)
	}

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			...(user.admin ? {} : {clientId: client.id}),
			cancelledAt: null,
		},
		select: {
			id: true,
			title: true,
			cancelledAt: true,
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
	if (event._count.guests === 0) {
		throw await redirectWithToast(`/events/${event.id}/guests`, {
			status: 'info',
			title: 'No guests found',
			description: 'Add guests to your event before creating a campaign',
		})
	}

	return {event, slug}
}

export default function Campaign() {
	const {event} = useLoaderData<typeof loader>()
	return (
		<>
			<Outlet />
			<EventFloatingMenu
				eventId={event.id}
				guestCount={event._count.guests}
				cancelled={!!event.cancelledAt}
			/>
		</>
	)
}
