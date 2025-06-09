import coverAssetUrl from '@/assets/images/cover.png?url'
import {prisma} from '@/utils/data/db.server'
import {invariantResponse} from '@epic-web/invariant'
import {EventType} from '@prisma/client'
import {convert} from 'html-to-text'
import {Outlet} from 'react-router'
import {type Route} from './+types/route'

export const EVENT_PUBLIC_PATH_REGEX = /^\/events\/p\/(?<eventId>\w+)(\/.*)?$/

export const meta: Route.MetaFunction = ({matches, data}) => {
	const filteredParentMeta = matches
		.flatMap(match => (match?.id === 'root' ? (match.meta ?? []) : []))
		.filter(
			meta =>
				!('title' in meta) &&
				'name' in meta &&
				![
					'og:title',
					'og:description',
					'description',
					'og:site_name',
					'og:image',
					'og:image:secure_url',
					'og:url',
				].includes(meta.name as string),
		)

	const eventImageUrl = data?.event.image?.variants[0]?.url
	const resizedImageUrl = eventImageUrl
		? eventImageUrl.replace('/public', '/w=1200,h=630,fit=pad')
		: coverAssetUrl

	const eventLogoUrl = data?.event.logo?.variants[0]?.url
	const logoUrl = eventLogoUrl
		? eventLogoUrl.replace('/public', '/w=1200,h=630,fit=pad')
		: 'https://framerusercontent.com/images/5bKHtW5FXcXAnTyK4t0xomsbNGs.png?scale-down-to=256'

	const descriptionText = convert(
		data?.event.description ||
			'Localista is a CDP that combines AI, intelligent automation and proprietary access to data to generate immediate business value and significant ROI improvements for our customers.',
	)
		.replace(/\n{2,}/g, '\n')
		.trim()

	return [
		...filteredParentMeta,
		{
			title: `${data?.event ? data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:site_name',
			property: 'og:site_name',
			content: 'Localista',
		},
		{name: 'og:logo', property: 'og:logo', content: logoUrl},
		{
			name: 'description',
			property: 'description',
			content: descriptionText,
		},
		{
			name: 'og:description',
			property: 'og:description',
			content: descriptionText,
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `${data?.event.client.slug ? `https://${data.event.client.slug}.localista.ai` : 'https://app.localista.ai'}/events/p/${data?.event.id}`,
		},
		{
			name: 'og:image',
			property: 'og:image',
			itemprop: 'image',
			content: resizedImageUrl,
		},
		{
			name: 'og:image:secure_url',
			property: 'og:image:secure_url',
			content: resizedImageUrl,
		},
	]
}

export async function loader({params}: Route.LoaderArgs) {
	const id = params.id

	invariantResponse(id, 'Invalid event ID', {status: 400})

	const event = await prisma.event.findUnique({
		where: {id},
		select: {
			id: true,
			type: true,
			client: {
				select: {
					slug: true,
				},
			},
			logo: {
				select: {
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
			image: {
				select: {
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
			title: true,
			description: true,
			eventConfig: {
				select: {
					bgColor: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	invariantResponse(event.type === EventType.OWNED, 'No event pages found', {
		status: 404,
	})

	return {
		event,
		eventId: event.id,
		eventConfig: event.eventConfig,
	}
}

export default function PublicEventPathBase() {
	return (
		<div className="relative flex w-full justify-center">
			<Outlet />
		</div>
	)
}
