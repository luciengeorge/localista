import {invariantResponse} from '@epic-web/invariant'
import {
	CustomFieldDataType,
	EventType,
	ReviewStatus,
	Rsvp,
	WorkshopType,
	type Prisma,
} from '@prisma/client'
import {capitalCase, snakeCase} from 'change-case'
import currency from 'currency.js'
import {differenceInSeconds, format} from 'date-fns'
import pluralize from 'pluralize'
import {parsePhoneNumber} from 'react-phone-number-input'
import {PROD_DOMAIN} from '~/root'
import {TabsSchema} from '~/routes/events+/$id+/guests'
import {requireUser} from '~/utils/auth/auth.server'
import {parseCustomFieldData} from '~/utils/custom-field/custom_field'
import {prisma} from '~/utils/data/db.server'
import {
	parseDate,
	secondsToDhm,
	secondsToDhms,
} from '~/utils/date-time/date-time'
import {getGuestlistFieldInfos} from '~/utils/guests/guests.server'
import {toSentence} from '~/utils/misc/array'
import {getSymbol} from '~/utils/misc/currencies'
import type {Route} from './+types/download[.]csv'

interface FieldInfo {
	name: string
	hidden: boolean
	custom: boolean
}

type WorkshopAttendanceType = {
	id: string
	session: {
		startedAt: Date | null
		endedAt: Date | null
		workshop: {
			title: string
			type: WorkshopType
		}
	}
}

type EventCheckInType = {
	checkedInAt: Date
	checkedOutAt: Date | null
}

type ContactTagType = {
	tag: {
		name: string
	}
}

type GuestWithContactTags = {
	id: string
	rsvp: Rsvp
	rsvpedAt: Date | null
	createdAt: Date
	eventId: string
	notes: string | null
	scans: {id: string}[]
	eventCheckIns: EventCheckInType[]
	contact: {
		[key: string]: any
		owner: {
			firstName: string | null
			lastName: string | null
		} | null
		contactCustomFields: {
			id: string
			data: any
			customFieldId: string
		}[]
		contactTags: ContactTagType[]
	}
	workshopAttendances: WorkshopAttendanceType[]
}

export async function loader({request, params}: Route.ActionArgs) {
	const {client} = await requireUser(request)
	const eventId = params.id
	invariantResponse(eventId, 'eventId is required', {status: 400})

	const url = new URL(request.url)
	const tab = url.searchParams.get('tab')
		? TabsSchema.safeParse(url.searchParams.get('tab'))
		: TabsSchema.safeParse(TabsSchema.Values.invited)
	invariantResponse(tab.success, 'Invalid tab', {status: 400})

	const parsedTab = tab.data

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			clientId: client.id,
		},
		select: {
			title: true,
			waitlistEnabledAt: true,
			type: true,
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const guestListFieldInfos = (await getGuestlistFieldInfos(
		eventId,
	)) as FieldInfo[]
	const visibleContactFields = guestListFieldInfos.filter(
		field => !field.custom && !field.hidden && field.name !== 'photoUrl',
	)
	const visibleCustomFields = guestListFieldInfos
		.filter(field => field.custom && !field.hidden)
		.map(field => field.name)

	// Build the select object for the contact fields
	const selectedContactFields = visibleContactFields.reduce<
		Record<string, boolean | object>
	>((acc, field) => {
		if (field.name === 'tags') {
			acc.contactTags = {
				select: {
					tag: {
						select: {
							name: true,
						},
					},
				},
			}
		} else {
			acc[field.name] = true
		}
		return acc
	}, {})

	const customFields = await prisma.customField.findMany({
		where: {
			clientId: client.id,
			name: {
				in: visibleCustomFields,
			},
		},
		select: {
			id: true,
			label: true,
			datatype: true,
			defaultData: true,
		},
	})

	const waitlistFilter: Prisma.GuestWhereInput = {
		...(event.waitlistEnabledAt
			? {
					reviewedAt: {
						not: null,
					},
					reviewedById: {
						not: null,
					},
					reviewStatus: ReviewStatus.APPROVED,
				}
			: {}),
	}

	const guests = (await prisma.guest.findMany({
		where: {
			event: {
				id: eventId,
				clientId: client.id,
			},
			...(parsedTab === TabsSchema.Values.invited
				? waitlistFilter
				: parsedTab === TabsSchema.Values.waitlist
					? {
							reviewedAt: null,
							reviewedBy: null,
							reviewStatus: ReviewStatus.PENDING,
						}
					: parsedTab === TabsSchema.Values.going
						? {rsvp: Rsvp.YES, ...waitlistFilter}
						: parsedTab === TabsSchema.Values.notGoing
							? {rsvp: Rsvp.NO, ...waitlistFilter}
							: parsedTab === TabsSchema.Values.checkedIn
								? {
										eventCheckIns: {
											some: {
												checkedOutAt: null,
											},
										},
										...waitlistFilter,
									}
								: parsedTab === TabsSchema.Values.checkedOut
									? {
											eventCheckIns: {
												some: {},
												every: {
													checkedOutAt: {
														not: null,
													},
												},
											},
											...waitlistFilter,
										}
									: parsedTab === TabsSchema.Values.rejected
										? {
												reviewedAt: {
													not: null,
												},
												reviewedById: {
													not: null,
												},
												reviewStatus: ReviewStatus.REJECTED,
											}
										: parsedTab === TabsSchema.Values.bookedMeetings
											? {
													contact: {
														meetingParticipants: {
															some: {},
														},
													},
												}
											: {}),
		},
		select: {
			id: true,
			rsvp: true,
			rsvpedAt: true,
			createdAt: true,
			eventId: true,
			notes: true,
			scans: {
				distinct: ['userId'],
				select: {id: true},
			},
			eventCheckIns: {
				select: {
					checkedInAt: true,
					checkedOutAt: true,
				},
				orderBy: {
					checkedInAt: 'desc',
				},
			},
			contact: {
				select: {
					...selectedContactFields,
					owner: {
						select: {
							firstName: true,
							lastName: true,
						},
					},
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
	})) as unknown as GuestWithContactTags[]

	const rows = guests.map((guest: GuestWithContactTags) => {
		const lastCheckout = guest.eventCheckIns
			.filter((checkin: EventCheckInType) => checkin.checkedOutAt)
			.sort(
				(a: EventCheckInType, b: EventCheckInType) =>
					b.checkedOutAt!.getTime() - a.checkedOutAt!.getTime(),
			)[0]
		const firstCheckin = guest.eventCheckIns[0]
		const values = [
			`${process.env.NODE_ENV === 'production' ? PROD_DOMAIN : 'http://localhost:3000'}/events/${eventId}/guests/${guest.id}`,
			guest.contact.owner
				? `${guest.contact.owner.firstName || ''} ${guest.contact.owner.lastName || ''}`.trim()
				: '',
			...(event.type === EventType.THIRD_PARTY
				? [pluralize('time', guest.scans.length, true)]
				: [
						guest.eventCheckIns.length > 0 ? 'Yes' : 'No',
						guest.eventCheckIns.length > 0 && firstCheckin
							? format(firstCheckin.checkedInAt, 'yyyy-MM-dd HH:mm:ss')
							: '',
						lastCheckout
							? format(lastCheckout.checkedOutAt!, 'yyyy-MM-dd HH:mm:ss')
							: '',
						firstCheckin && lastCheckout
							? secondsToDhm(
									differenceInSeconds(
										lastCheckout.checkedOutAt!,
										firstCheckin.checkedInAt,
									),
								)
							: '',
						guest.rsvp,
					]),
			...visibleContactFields.map((field: FieldInfo) => {
				if (field.name === 'tags') {
					return guest.contact.contactTags
						.map((contactTag: ContactTagType) => contactTag.tag.name)
						.join(', ')
				}
				return guest.contact[field.name]
			}),
			guest.rsvpedAt ? format(guest.rsvpedAt, 'yyyy-MM-dd HH:mm:ss') : '',
			guest.notes,
			format(guest.createdAt, 'yyyy-MM-dd HH:mm:ss'),
			guest.workshopAttendances.length,
			toSentence(
				guest.workshopAttendances
					.filter(
						(attendance: WorkshopAttendanceType) =>
							attendance.session.workshop.type === WorkshopType.WORKSHOP,
					)
					.map(
						(attendance: WorkshopAttendanceType) =>
							attendance.session.workshop.title,
					),
			),
			toSentence(
				guest.workshopAttendances
					.filter(
						(attendance: WorkshopAttendanceType) =>
							attendance.session.workshop.type === WorkshopType.VISIT,
					)
					.map(
						(attendance: WorkshopAttendanceType) =>
							attendance.session.workshop.title,
					),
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
				const parsedFieldData = parseCustomFieldData({
					...field,
					defaultData: {
						...((field.defaultData ?? {}) as Record<string, any>),
						...((contactCustomField?.data ?? {}) as Record<string, any>),
					},
				})
				if (!contactCustomField) return parsedFieldData?.value

				const fieldData = parseCustomFieldData({
					datatype: field.datatype,
					defaultData: {
						...((field.defaultData ?? {}) as Record<string, any>),
						...((contactCustomField?.data ?? {}) as Record<string, any>),
					},
					id: field.id,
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
		'Owner',
		...(event.type === EventType.THIRD_PARTY
			? ['Scans']
			: [
					'Came to event',
					'Checked in at',
					'Last checked out',
					'Stayed for',
					'RSVP',
				]),
		...visibleContactFields.map(field => capitalCase(field.name)),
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
			'Content-Disposition': `attachment; filename="${snakeCase(event.title)}_guests_${parsedTab}.csv"`,
		},
	})
}
