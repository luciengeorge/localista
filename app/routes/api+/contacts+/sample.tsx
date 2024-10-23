import {faker} from '@faker-js/faker'
import {redirect, type ActionFunctionArgs} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'
import {redirectWithToast} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'

export async function loader() {
	return redirect('/contacts')
}

export async function action({request}: ActionFunctionArgs) {
	const {client} = await requireUser(request)

	const contacts = Array.from({length: 10}).map(() => {
		const firstName = faker.person.firstName()
		const lastName = faker.person.lastName()

		return {
			firstName,
			lastName,
			email: faker.internet.email({
				allowSpecialCharacters: false,
				provider: 'gmail.com',
			}),
			phone: faker.phone.number({style: 'international'}),
			instagramHandle: faker.internet.userName({firstName, lastName}),
			birthdate: faker.date
				.birthdate({mode: 'age', min: 18, max: 79})
				.toString(),
			clientId: client.id,
		}
	})

	const result = await prisma.contact
		.createMany({
			data: contacts,
		})
		.catch(async () => {
			throw await redirectWithToast('/contacts', {
				status: 'error',
				title: 'Something went wrong',
				description: 'Failed to create contacts',
			})
		})

	return await redirectWithToast('/contacts', {
		status: 'success',
		title: 'Contacts created',
		description: `${result.count} contacts have been created`,
	})
}
