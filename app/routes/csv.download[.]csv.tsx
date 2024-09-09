import {unstable_defineLoader as defineLoader} from '@remix-run/node'
import {requireUser} from '~/utils/auth.server'

export const loader = defineLoader(async ({request}) => {
	await requireUser(request)

	const headers = [
		'Channel',
		'First Name',
		'Last Name',
		'Birthdate',
		'Email',
		'Phone Number',
		'Photo URL',
		'Instagram Handle',
		'Description',
		'Any additional column',
	]
	//WHATSAPP,John,Smith,01/01/1990,john@smith.com,1234567890,https://www.google.com,@johnsmith,A description,Some additional information
	const rows = [
		[
			'WHATSAPP',
			'John',
			'Smith',
			'01/01/1990',
			'john@smith.com',
			'1234567890',
			'https://www.google.com',
			'@johnsmith',
			'A description',
			'Some additional information',
		],
		[
			'EMAIL',
			'Bob',
			'Johnson',
			'03/03/1992',
			'bob@johnson.com',
			'1122334455',
			'https://www.google.com',
			'@bobjohnson',
			'A description',
			'Some additional information',
		],
		[
			'INSTAGRAM',
			'Alice',
			'Williams',
			'04/04/1993',
			'alice@williams.com',
			'6677889900',
			'https://www.google.com',
			'@alicewilliams',
			'A description',
			'Some additional information',
		],
		[
			'TELEGRAM',
			'Charlie',
			'Brown',
			'05/05/1994',
			'charlie@brown.com',
			'5566778899',
			'https://www.google.com',
			'@charliebrown',
			'A description',
			'Some additional information',
		],
		[
			'LINKEDIN',
			'Diana',
			'Green',
			'06/06/1995',
			'diana@green.com',
			'4455667788',
			'https://www.google.com',
			'@dianagreen',
			'A description',
			'Some additional information',
		],
		[
			'TWITTER',
			'Eve',
			'White',
			'07/07/1996',
			'eve@white.com',
			'3344556677',
			'https://www.google.com',
			'@evewhite',
			'A description',
			'Some additional information',
		],
	]
	const csvContent = [headers, ...rows].join('\n')
	return new Response(csvContent, {
		headers: {
			'Content-Type': 'text/csv',
			'Content-Disposition': 'attachment; filename="contacts.csv"',
			'Cache-Control': 'public, max-age=31536000, immutable',
		},
	})
})
