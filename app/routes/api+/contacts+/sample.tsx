import {EVENT_PATH_REGEX} from '@/routes/events+/$id+/route'
import {requireUser} from '@/utils/auth/auth.server'
import {redirectWithToast} from '@/utils/cookies/toast.server'
import {prisma} from '@/utils/data/db.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {faker} from '@faker-js/faker'
import {redirect} from 'react-router'
import {safeRedirect} from 'remix-utils/safe-redirect'
import {type Route} from './+types/sample'

export async function loader() {
	return redirect('/contacts')
}

export async function action({request}: Route.ActionArgs) {
	const {client} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const rawRedirectTo = formData.get('redirectTo')
	const redirectTo = typeof rawRedirectTo === 'string' ? rawRedirectTo : null
	const eventId = redirectTo
		? redirectTo.match(EVENT_PATH_REGEX)?.groups?.eventId
		: null
	const event = eventId
		? await prisma.event.findUnique({
				where: {id: eventId},
				select: {id: true},
			})
		: null

	const contacts = Array.from({length: 10}).map(() => {
		const firstName = faker.person.firstName()
		const lastName = faker.person.lastName()

		return {
			firstName,
			lastName,
			email: faker.internet
				.email({
					allowSpecialCharacters: false,
					provider: 'gmail.com',
				})
				.trim()
				.toLowerCase(),
			phone: faker.phone.number({style: 'international'}),
			instagramHandle: faker.internet.userName({firstName, lastName}),
			birthdate: faker.date
				.birthdate({mode: 'age', min: 18, max: 79})
				.toString(),
			clientId: client.id,
		}
	})

	const dbContacts = await prisma.contact
		.createManyAndReturn({
			data: contacts,
			select: {
				id: true,
			},
		})
		.catch(async () => {
			throw await redirectWithToast('/contacts', {
				status: 'error',
				title: 'Something went wrong',
				description: 'Failed to create contacts',
			})
		})
	if (redirectTo && event) {
		const guests = await prisma.guest
			.createMany({
				data: dbContacts.map(({id}) => ({
					contactId: id,
					eventId: event.id,
				})),
			})
			.catch(async () => {
				throw await redirectWithToast('/contacts', {
					status: 'error',
					title: 'Something went wrong',
					description: 'Failed to create guests',
				})
			})

		return await redirectWithToast(safeRedirect(redirectTo, '/contacts'), {
			status: 'success',
			title: 'Guests added',
			description: `${guests.count} guests have been added to your event`,
		})
	}

	return await redirectWithToast('/contacts', {
		status: 'success',
		title: 'Contacts created',
		description: `${dbContacts.length} contacts have been created`,
	})
}
