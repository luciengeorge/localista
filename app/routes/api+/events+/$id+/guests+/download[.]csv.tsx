import {invariantResponse} from '@epic-web/invariant'
import {CustomFieldDataType, WorkshopType} from '@prisma/client'
import {type ActionFunctionArgs} from '@remix-run/node'
import {snakeCase} from 'change-case'
import currency from 'currency.js'
import {differenceInSeconds, format} from 'date-fns'
import {parsePhoneNumber} from 'react-phone-number-input'
import {PROD_DOMAIN} from '~/root'
import {toSentence} from '~/utils/array'
import {requireUser} from '~/utils/auth.server'
import {getSymbol} from '~/utils/currencies'
import {parseCustomFieldData} from '~/utils/custom_field/custom_field'
import {prisma} from '~/utils/db.server'
import {parseDate, secondsToDhms} from '~/utils/misc'

export async function loader({request, params}: ActionFunctionArgs) {
	const {client} = await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'eventId is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			clientId: client.id,
		},
		select: {
			title: true,
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const customFields = await prisma.customField.findMany({
		where: {
			clientId: client.id,
		},
		select: {
			id: true,
			label: true,
			datatype: true,
			defaultData: true,
		},
	})

	const guests = await prisma.guest.findMany({
		where: {
			event: {
				id: eventId,
				clientId: client.id,
			},
		},
		select: {
			id: true,
			rsvp: true,
			rsvpedAt: true,
			createdAt: true,
			eventId: true,
			notes: true,
			contact: {
				select: {
					email: true,
					firstName: true,
					lastName: true,
					phone: true,
					instagramHandle: true,
					contactCustomFields: {
						select: {
							id: true,
							data: true,
							customFieldId: true,
						},
					},
				},
			},
			workshopAttendances: {
				select: {
					id: true,
					session: {
						select: {
							startedAt: true,
							endedAt: true,
							workshop: {
								select: {
									title: true,
									type: true,
								},
							},
						},
					},
				},
			},
		},
	})

	const rows = guests.map(guest => {
		const values = [
			`${process.env.NODE_ENV === 'production' ? PROD_DOMAIN : 'http://localhost:3000'}/events/${eventId}/guests/${guest.id}`,
			guest.rsvp,
			guest.contact.email,
			guest.contact.firstName,
			guest.contact.lastName,
			guest.contact.phone,
			guest.contact.instagramHandle,
			guest.rsvpedAt ? format(guest.rsvpedAt, 'yyyy-MM-dd HH:mm:ss') : '',
			guest.notes,
			format(guest.createdAt, 'yyyy-MM-dd HH:mm:ss'),
			guest.workshopAttendances.length,
			toSentence(
				guest.workshopAttendances
					.filter(
						attendance =>
							attendance.session.workshop.type === WorkshopType.WORKSHOP,
					)
					.map(attendance => attendance.session.workshop.title),
			),
			toSentence(
				guest.workshopAttendances
					.filter(
						attendance =>
							attendance.session.workshop.type === WorkshopType.VISIT,
					)
					.map(attendance => attendance.session.workshop.title),
			),
			secondsToDhms(
				guest.workshopAttendances.reduce((acc, attendance) => {
					return (
						acc +
						(attendance.session.endedAt && attendance.session.startedAt
							? differenceInSeconds(
									attendance.session.endedAt,
									attendance.session.startedAt,
								)
							: 0)
					)
				}, 0) / guest.workshopAttendances.length,
			),
			...customFields.map(field => {
				const contactCustomField = guest.contact.contactCustomFields.find(
					cf => cf.customFieldId === field.id,
				)
				const parsedFieldData = parseCustomFieldData(field)
				if (!contactCustomField) return parsedFieldData?.value

				const fieldData = parseCustomFieldData({
					datatype: field.datatype,
					defaultData: contactCustomField.data || field.defaultData,
				})
				switch (fieldData.datatype) {
					case undefined:
						return ''
					case CustomFieldDataType.DATETIME:
						try {
							return fieldData.value
								? format(parseDate(fieldData.value), 'yyyy-MM-dd HH:mm:ss')
								: ''
						} catch (e) {
							return fieldData.value
						}
					case CustomFieldDataType.MONEY:
						return fieldData.value && fieldData.currency
							? currency(fieldData.value, {
									symbol: getSymbol(fieldData.currency),
								})?.format({useVedic: true})
							: ''
					case CustomFieldDataType.PHONE:
						return typeof fieldData.value === 'string'
							? parsePhoneNumber(fieldData.value)?.formatInternational() ||
									fieldData.value
							: ''
					default:
						return fieldData.value
				}
			}),
		]

		return values
			.map(value => {
				if (value === null || value === undefined) return ''
				const stringValue = String(value)
				if (
					stringValue.includes(',') ||
					stringValue.includes('\n') ||
					stringValue.includes('"')
				) {
					return `"${stringValue.replace(/"/g, '""')}"`
				}
				return stringValue
			})
			.join(',')
	})

	const headers = [
		'Profile',
		'RSVP',
		'Email',
		'First Name',
		'Last Name',
		'Phone',
		'Instagram Handle',
		'RSVPed At',
		'Notes',
		'Created At',
		'Number of workshops attended',
		'Workshops attended',
		'Visits attended',
		'Average attendance time',
		...customFields.map(field => field.label),
	]
	const encoder = new TextEncoder()
	const BOM = '\uFEFF'
	const csvContent =
		BOM + [headers.map(h => `"${h}"`).join(','), ...rows].join('\n')
	const encodedContent = encoder.encode(csvContent)
	return new Response(encodedContent, {
		headers: {
			'Content-Type': 'text/csv; charset=utf-8',
			'Content-Disposition': `attachment; filename="${snakeCase(event.title)}_guests.csv"`,
		},
	})
}
