import {invariantResponse} from '@epic-web/invariant'
// import {ReviewStatus} from '@prisma/client'
import {type LoaderFunctionArgs, type MetaFunction} from '@remix-run/node'
import {redirect, useLoaderData, useParams} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {Error} from '~/components/error'
import {GuestSheetInner} from '~/components/guests/guest-sheet/inner'
import {HUBSPOT_PROVIDER_NAME} from '~/components/provider_connection_form'
import {serialize, TabsSchema} from '~/routes/events+/$id+/guests'
import {requireUser} from '~/utils/auth/auth.server'
import {prisma} from '~/utils/data/db.server'
import {getGuestlistFieldInfos} from '~/utils/guests/guests.server'

export const CONVERSATION_CREATE_KEY = 'conversationCreate'

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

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
			title: 'Guest | Localista',
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: 'Guest | Localista',
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/${data?.guest.eventId}/guests/${data?.guest.id}`,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const {
		client,
		client: {id: clientId},
		user,
	} = await requireUser(request)

	const id = params.guestId
	invariantResponse(id, 'Guest ID is required', {status: 404})

	const connection = await prisma.connection.findFirst({
		where: {
			providerName: HUBSPOT_PROVIDER_NAME,
			clientId,
		},
		select: {
			id: true,
		},
	})

	const url = new URL(request.url)
	const searchParams = url.searchParams
	const detailsTab = searchParams.get('detailsTab')
	if (detailsTab === TabsSchema.Values.bookedMeetings && !connection?.id) {
		searchParams.delete('detailsTab')
		throw redirect(`${url.pathname}?${searchParams.toString()}`)
	}

	const customFields = await prisma.customField.findMany({
		where: {
			clientId,
		},
		select: {
			id: true,
			datatype: true,
			defaultData: true,
			name: true,
			label: true,
		},
	})

	const guest = await prisma.guest.findUnique({
		where: {
			id,
			contact: {clientId},
		},
		select: {
			id: true,
			eventId: true,
			notes: true,
			rating: true,
			reviewStatus: true,
			rsvp: true,
			consentedToTermsAt: true,
			consentedToMarketingAt: true,
			event: {
				select: {id: true, type: true, waitlistEnabledAt: true},
			},
			contact: {
				omit: {createdAt: true, updatedAt: true, clientId: true},
				include: {
					contactCustomFields: {
						select: {
							id: true,
							data: true,
							customFieldId: true,
							contactId: true,
						},
					},
					owner: {
						select: {
							firstName: true,
							lastName: true,
						},
					},
					image: {
						select: {
							id: true,
							variants: {
								select: {url: true},
							},
						},
					},
					contactTags: {
						select: {
							id: true,
							tag: {
								select: {
									id: true,
									name: true,
								},
							},
						},
					},
					company: {
						select: {
							id: true,
							name: true,
							size: true,
							logoUrl: true,
							websiteUrl: true,
							linkedinUrl: true,
						},
					},
				},
			},
			eventCheckIns: {
				select: {
					id: true,
					checkedInAt: true,
					checkedOutAt: true,
				},
			},
		},
	})
	invariantResponse(guest, 'Guest not found', {status: 404})

	const registrationForm = await prisma.registrationForm.findUniqueOrThrow({
		where: {
			eventId: guest.event.id,
		},
		select: {
			id: true,
			termsConsentUrl: true,
			marketingConsentUrl: true,
			steps: {
				select: {
					id: true,
					title: true,
					subTitle: true,
					fields: {
						select: {
							id: true,
							label: true,
							name: true,
							customFieldId: true,
						},
						orderBy: {order: 'asc'},
					},
				},
				orderBy: {number: 'asc'},
			},
		},
	})
	const contactRegFormCustomFields = await prisma.contactCustomField.findMany({
		where: {contactId: guest.contact.id},
		select: {
			id: true,
			data: true,
			customFieldId: true,
			customField: {
				select: {
					id: true,
					label: true,
					name: true,
					datatype: true,
					defaultData: true,
				},
			},
		},
	})
	const miniGuestForms = guest
		? await prisma.miniGuestForm.findMany({
				where: {eventId: guest.eventId},
				select: {
					id: true,
					title: true,
				},
			})
		: null

	const checkedIn = guest.eventCheckIns.find(
		checkIn => checkIn.checkedInAt && !checkIn.checkedOutAt,
	)
	const checkedOut = guest.eventCheckIns.find(
		checkIn => checkIn.checkedInAt && checkIn.checkedOutAt,
	)

	const guestListFieldInfos = await getGuestlistFieldInfos(guest.eventId)

	const meetingLinks = connection?.id
		? await prisma.meetingLink.findMany({
				where: {
					userId: user.id,
					connectionId: connection.id,
					eventId: guest.eventId,
				},
				select: {
					id: true,
					link: true,
					name: true,
				},
			})
		: []

	return {
		client,
		guest: {
			...guest,
			checkedIn,
			checkedOut,
			pending: !checkedIn && !checkedOut,
		},
		registrationForm,
		contactRegFormCustomFields,
		customFields,
		event: guest.event,
		contact: guest.contact,
		user,
		userId: user.id,
		eventId: guest.eventId,
		guestListFieldInfos,
		miniGuestForms,
		meetingLinks,
		connection,
	}
}

export default function GuestPane() {
	const loaderData = useLoaderData<typeof loader>()

	return <GuestSheetInner loaderData={loaderData} />
}

export function ErrorBoundary() {
	const {id: eventId} = useParams()
	const [query] = useQueryState('q')
	return (
		<Error statusCode={404}>
			<Error.Title>Guest not found</Error.Title>
			<Error.Message>The guest you're looking for doesn't exist</Error.Message>
			<Error.CTA to={`/events/${eventId}/guests${serialize({q: query})}`}>
				Go back to guests
			</Error.CTA>
		</Error>
	)
}
