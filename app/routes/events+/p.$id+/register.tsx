import coverAssetUrl from '@/assets/images/cover.png?url'
import BackLink from '@/components/backlink'
import EventLogo from '@/components/events/logo'
import {RegistrationFormField} from '@/components/events/registration-form-builder/field'
import {ErrorList, Form} from '@/components/forms'
import ArticleContainer from '@/components/ui/article-container'
import {Button} from '@/components/ui/button'
import {Checkbox} from '@/components/ui/checkbox'
import {Label} from '@/components/ui/label'
import {Tooltip, TooltipContent, TooltipTrigger} from '@/components/ui/tooltip'
import {useLogPathView} from '@/hooks/analytics/openpanel/use-log-path-view'
import {useIsPending} from '@/hooks/use-is-pending'
import {upsertCommunicationTask} from '@/tasks/upsert-communication-task'
import {trackOpClientEvent} from '@/utils/analytics/openpanel/openpanel.client'
import {trackOpEvent} from '@/utils/analytics/openpanel/openpanel.server'
import {EmailSchema, NameSchema} from '@/utils/auth/auth-schemas'
import {getUser} from '@/utils/auth/auth.server'
import {sendWaitlistAutomatedEmail} from '@/utils/communication/emails/helpers.server'
import {CAMPAIGN_TEMPLATES} from '@/utils/communication/emails/schemas'
import {
	findExistingContact,
	upsertContact,
} from '@/utils/contacts/contacts.server'
import {ContactFormSchema} from '@/utils/contacts/schemas'
import {registrationStorage} from '@/utils/cookies/registration.server'
import {
	createToastHeaders,
	redirectWithToast,
} from '@/utils/cookies/toast.server'
import {
	mapCustomFieldData,
	parseCustomFieldData,
} from '@/utils/custom-field/custom_field'
import {CustomFieldFormFieldSchema} from '@/utils/custom-field/schema'
import {prisma} from '@/utils/data/db.server'
import {getEventConfigComponentProps} from '@/utils/events/event-config'
import {getEventPublicUrl} from '@/utils/events/events'
import {getIsPaidEvent} from '@/utils/events/events.server'
import {
	generateToastDescription,
	redirectToCheckoutSession,
	trackRegistrationWithCustomerIo,
} from '@/utils/events/registrations/helpers.server'
import {validatePostRequest} from '@/utils/forms/forms.server'
import {getContrastingColor, shiftHexColor} from '@/utils/misc/colors'
import {cn, isObjectEmpty} from '@/utils/misc/misc'
import {StripePaymentIntentStatusSchema} from '@/utils/stripe/schemas'
import {getLocaleFromRequest} from '@/utils/web-http/request.server'
import {
	getFormProps,
	getInputProps,
	useForm,
	type FieldMetadata,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {
	Channel,
	CustomFieldDataType,
	ReviewStatus,
	Rsvp,
	TemplateType,
	type CustomField,
	type EventConfig,
} from '@prisma/client'
import {PrismaClientKnownRequestError} from '@prisma/client/runtime/library'
import {captureException} from '@sentry/react-router'
import {isAfter} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import intelTelInputStylesheet from 'intl-tel-input/build/css/intlTelInput.css?url'
import {parseAsInteger, useQueryState} from 'nuqs'
import {useEffect, useRef, useState} from 'react'
import {Link, data, redirect} from 'react-router'
import {toast} from 'sonner'
import {useSpinDelay} from 'spin-delay'
import {useDebouncedCallback} from 'use-debounce'
import {z, type ZodTypeAny} from 'zod'
import RsvpField from '~/app/components/rsvp-field'
import {TruncatedText} from '~/app/components/truncated_text'
import {type Route} from './+types/register'

export const links: Route.LinksFunction = () => {
	return [
		{
			rel: 'stylesheet',
			href: intelTelInputStylesheet,
		},
	]
}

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
			itemProp: 'image',
			content: resizedImageUrl,
		},
		{
			name: 'og:image:secure_url',
			property: 'og:image:secure_url',
			content: resizedImageUrl,
		},
	]
}

interface RelativeFontSizeValue {
	toTailwindCn: string
	toPX: number
}

export interface RelativeFontSizeValues {
	smaller: RelativeFontSizeValue
	normal: RelativeFontSizeValue
	larger: RelativeFontSizeValue
}

export type EventConfigWithoutId = Omit<EventConfig, 'id' | 'eventId'>

interface FormStepPrimitive {
	fields: FieldInfoPrimitive[]
}
interface FieldInfoPrimitive {
	name: string
	customField?: CustomField
	required?: boolean
}

async function getEvent({id, user}: {id: string; user: any}) {
	return await prisma.event.findUnique({
		where: {id, ...(user ? {} : {draft: false})},
		select: {
			id: true,
			title: true,
			description: true,
			draft: true,
			waitlistEnabledAt: true,
			startDate: true,
			endDate: true,
			timezone: true,
			client: {
				select: {
					id: true,
					slug: true,
					stripeAccount: {
						select: {
							stripeId: true,
							chargesEnabled: true,
							detailsSubmitted: true,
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
			logo: {
				select: {
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
			ticketPriceCents: true,
			form: {
				select: {
					id: true,
					submitButtonText: true,
					redirectTo: true,
					termsConsentUrl: true,
					termsConsentText: true,
					termsConsentRequired: true,
					marketingConsentUrl: true,
					marketingConsentText: true,
					marketingConsentRequired: true,
					steps: {
						select: {
							id: true,
							number: true,
							title: true,
							subTitle: true,
							fields: {
								select: {
									id: true,
									order: true,
									type: true,
									name: true,
									placeholder: true,
									label: true,
									base: true,
									required: true,
									customFieldId: true,
									customFieldType: true,
								},
							},
						},
						orderBy: {
							number: 'asc',
						},
					},
				},
			},
		},
	})
}

async function getDefferedEvent({id, user}: {id: string; user: any}) {
	return await prisma.event.findUnique({
		where: {id, ...(user ? {} : {draft: false})},
		select: {
			id: true,
			title: true,
			startDate: true,
			capacity: true,
			endDate: true,
			timezone: true,
			description: true,
			externalLandingPageUrl: true,
			externalRsvpUrl: true,
			ticketPriceCents: true,
			ticketCurrency: true,
			draft: true,
			cancelledAt: true,
			clientId: true,
			logo: {
				select: {
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
			user: {
				select: {
					firstName: true,
					lastName: true,
				},
			},
			address: {
				select: {
					street: true,
					street2: true,
					city: true,
					state: true,
					postalCode: true,
					country: true,
					latitude: true,
					longitude: true,
				},
			},
			guests: {
				select: {
					id: true,
					rsvp: true,
					contact: {
						select: {
							firstName: true,
							lastName: true,
							company: {
								select: {
									id: true,
									name: true,
								},
							},
							image: {
								select: {
									id: true,
									variants: {
										select: {
											url: true,
										},
									},
								},
							},
						},
					},
				},
				where: {
					rsvp: Rsvp.YES,
				},
			},
			image: {
				select: {
					id: true,
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
			client: {
				select: {
					id: true,
					name: true,
					slug: true,
					stripeAccount: {
						select: {
							id: true,
							stripeId: true,
							chargesEnabled: true,
							detailsSubmitted: true,
						},
					},
				},
			},
			eventConfig: {
				select: {
					font: true,
					titleColor: true,
					accentColor: true,
					textColor: true,
					btnColor: true,
					bgColor: true,
					showAttendance: true,
					showLocation: true,
				},
			},
			form: {
				select: {
					id: true,
					submitButtonText: true,
					redirectTo: true,
					termsConsentUrl: true,
					termsConsentText: true,
					termsConsentRequired: true,
					marketingConsentUrl: true,
					marketingConsentText: true,
					marketingConsentRequired: true,
					steps: {
						select: {
							id: true,
							number: true,
							title: true,
							subTitle: true,
							fields: {
								select: {
									id: true,
									order: true,
									type: true,
									name: true,
									placeholder: true,
									label: true,
									base: true,
									required: true,
									customFieldId: true,
									customFieldType: true,
								},
							},
						},
						orderBy: {
							number: 'asc',
						},
					},
				},
			},
		},
	})
}

function mapFieldToZod({name, required}: FieldInfoPrimitive) {
	let schema: ZodTypeAny = z.string()

	switch (name) {
		case 'firstName':
			schema = NameSchema
			break
		case 'lastName':
			schema = NameSchema
			break
		case 'email':
			schema = EmailSchema
			break
		case 'birthdate':
			schema = z.string().refine(val => !isNaN(Date.parse(val)), 'Invalid date')
			break
		case 'rsvp':
			schema = z.nativeEnum(Rsvp)
			break
		default:
			schema = z.string()
			break
	}

	return required ? schema : schema.optional()
}

type LoaderReturnType = Awaited<ReturnType<typeof loader>>
type EventFormStepsType = NonNullable<
	LoaderReturnType['data']['event']['form']
>['steps']

function generateDynamicSchema(
	steps: EventFormStepsType,
	customFields: CustomField[],
) {
	const stepsFormattedForSchema: FormStepPrimitive[] =
		steps.map(step => ({
			fields: step.fields.map(field => {
				const matchedCustomField = customFields.find(
					({id}) => id === field.customFieldId,
				)
				return {
					name: field.name,
					customField: matchedCustomField,
					required: field.required,
				}
			}),
		})) ?? []

	const dynamicFields: Record<string, ZodTypeAny> = {}
	stepsFormattedForSchema?.forEach(step => {
		step.fields.forEach(field => {
			if (!field.customField) {
				dynamicFields[field.name] = mapFieldToZod(field)
			}
		})
	})

	return z.object({
		...ContactFormSchema.shape,
		...dynamicFields,
		customFields: z.array(CustomFieldFormFieldSchema),
		token: z.string().optional(),
		rsvp: z.nativeEnum(Rsvp),
		consent: z.boolean().optional(),
		marketingConsent: z.boolean().optional(),
	})
}

export async function loader({request, params}: Route.LoaderArgs) {
	const {user} = await getUser(request)
	const locale = getLocaleFromRequest(request)

	const id = params.id
	invariantResponse(id, 'Event ID required', {status: 400})

	const url = new URL(request.url)

	const token = url.searchParams.get('token')
	const subdomain = url.hostname.split('.')[0]

	async function getGuest({
		guestId,
		token,
	}: {
		guestId: string | null
		token: any
	}) {
		return guestId || token
			? await prisma.guest.findUnique({
					where: {
						...(token ? {token} : {id: guestId!}),
					},
					select: {
						contact: {
							omit: {createdAt: true, updatedAt: true, clientId: true},
							include: {
								company: {
									select: {
										id: true,
										name: true,
									},
								},
								contactCustomFields: {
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
								},
							},
						},
						id: true,
						rsvp: true,
						rsvpedAt: true,
						consentedToMarketingAt: true,
						consentedToTermsAt: true,
					},
				})
			: null
	}

	const registrationSession = await registrationStorage.getSession(
		request.headers.get('cookie'),
	)
	const guestId = registrationSession.get(id) as string | null

	const [event, guest] = await Promise.all([
		getEvent({id, user}),
		getGuest({guestId, token}),
	])
	invariantResponse(event, 'Event not found', {status: 404})

	const registered = Boolean(
		guest?.id && guest.rsvp !== Rsvp.PENDING && guest.rsvpedAt,
	)

	if ((guestId || token) && !guest) {
		registrationSession.unset(event.id)
	}

	if (!event.form || isAfter(new Date(), event.endDate)) {
		throw redirect(
			getEventPublicUrl({
				eventId: event.id,
				clientSlug: event.client.slug,
			}),
		)
	}

	if (
		process.env.NODE_ENV === 'production' &&
		subdomain !== event.client.slug
	) {
		throw redirect(
			getEventPublicUrl({
				eventId: event.id,
				clientSlug: event.client.slug,
			}),
		)
	}

	const isPaidEvent = getIsPaidEvent(event, event.client)

	const customFieldIds =
		event.form?.steps
			.flatMap(step => step.fields)
			.map(field => field.customFieldId)
			.filter((id): id is string => id !== null) ?? []
	const customFields = await prisma.customField.findMany({
		where: {
			id: {
				in: customFieldIds,
			},
		},
	})

	return data(
		{
			id,
			event,
			user,
			registered,
			deferredEvent: getDefferedEvent({id, user}),
			locale,
			customFields,
			guest,
			isPaidEvent,
		},
		{
			headers: {
				'Set-cookie':
					await registrationStorage.commitSession(registrationSession),
			},
		},
	)
}

export async function action({request, params}: Route.ActionArgs) {
	const {id} = params
	invariantResponse(id, 'Event ID missing', {status: 400})
	const formData = await validatePostRequest(request)
	const event = await prisma.event.findUnique({
		where: {id},
		select: {
			id: true,
			title: true,
			description: true,
			startDate: true,
			endDate: true,
			timezone: true,
			capacity: true,
			externalLandingPageUrl: true,
			waitlistEnabledAt: true,
			ticketPriceCents: true,
			ticketCurrency: true,
			user: {
				select: {
					firstName: true,
					lastName: true,
					email: true,
				},
			},
			templates: {
				select: {
					id: true,
				},
				where: {
					type: {
						in: CAMPAIGN_TEMPLATES,
					},
				},
			},
			address: {
				select: {
					street: true,
					street2: true,
					city: true,
					state: true,
					postalCode: true,
					country: true,
					latitude: true,
					longitude: true,
				},
			},
			_count: {
				select: {
					guests: {
						where: {
							OR: [
								{
									event: {waitlistEnabledAt: {not: null}},
									rsvp: Rsvp.YES,
									reviewStatus: ReviewStatus.APPROVED,
								},
								{event: {waitlistEnabledAt: null}, rsvp: Rsvp.YES},
							],
						},
					},
				},
			},
			client: {
				select: {
					id: true,
					defaultEmailAccount: {
						select: {
							accountId: true,
							email: true,
							user: {
								select: {
									firstName: true,
									lastName: true,
								},
							},
						},
					},
					slug: true,
					customerIoApiKey: true,
					customerIoSiteId: true,
					customerIoRegion: true,
					customerIoEnabled: true,
					stripeAccount: {
						select: {
							id: true,
							stripeId: true,
							chargesEnabled: true,
							detailsSubmitted: true,
						},
					},
				},
			},
			image: {
				select: {
					id: true,
					variants: {
						select: {
							url: true,
						},
					},
				},
			},
			form: {
				select: {
					id: true,
					submitButtonText: true,
					redirectTo: true,
					termsConsentUrl: true,
					termsConsentRequired: true,
					marketingConsentRequired: true,
					marketingConsentUrl: true,
					steps: {
						select: {
							id: true,
							number: true,
							title: true,
							subTitle: true,
							fields: {
								select: {
									id: true,
									order: true,
									type: true,
									name: true,
									placeholder: true,
									label: true,
									base: true,
									required: true,
									customFieldId: true,
									customFieldType: true,
								},
							},
						},
						orderBy: {
							number: 'asc',
						},
					},
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const customFieldIds =
		event.form?.steps
			.flatMap(step => step.fields)
			.map(field => field.customFieldId)
			.filter((id): id is string => id !== null) ?? []
	const customFields = await prisma.customField.findMany({
		where: {
			id: {
				in: customFieldIds,
			},
		},
	})

	const FormSchema = generateDynamicSchema(
		event.form?.steps ?? [],
		customFields,
	)
	const submission = await parseWithZod(formData, {
		schema: FormSchema.transform(async (data, ctx) => {
			if (
				event.form?.termsConsentRequired &&
				event.form?.termsConsentUrl &&
				!data.consent
			) {
				ctx.addIssue({
					path: ['consent'],
					message: 'You must agree to the terms & conditions.',
					code: z.ZodIssueCode.custom,
				})
				return z.NEVER
			}
			if (
				event.form?.marketingConsentRequired &&
				event.form?.marketingConsentUrl &&
				!data.marketingConsent
			) {
				ctx.addIssue({
					path: ['marketingConsent'],
					message: 'You must agree to the marketing conditions.',
					code: z.ZodIssueCode.custom,
				})
				return z.NEVER
			}
			data.customFields.forEach((field, index) => {
				const customFieldData = field.customFieldData
				switch (customFieldData.datatype) {
					case CustomFieldDataType.MONEY: {
						if (customFieldData.value && !customFieldData.currency) {
							ctx.addIssue({
								path: ['customFields', index, 'customField', 'currency'],
								message: 'Currency is required for money fields.',
								code: z.ZodIssueCode.custom,
							})
							return z.NEVER
						}
						if (!customFieldData.value && customFieldData.currency) {
							ctx.addIssue({
								path: ['customFields', index, 'customField', 'value'],
								message: 'Default value is required for money fields.',
								code: z.ZodIssueCode.custom,
							})
							return z.NEVER
						}
						break
					}
					case CustomFieldDataType.SELECT: {
						if (
							customFieldData.possibleValues &&
							customFieldData.possibleValues.length < 1
						) {
							ctx.addIssue({
								path: ['customFields', index, 'customField', 'possibleValues'],
								message: 'Select fields require at least one possible value.',
								code: z.ZodIssueCode.custom,
							})
							return z.NEVER
						}
						break
					}
				}
			})

			return {
				...data,
				phone: data.phone_full,
				description: data.description || '',
				instagramHandle: data.instagramHandle?.startsWith('@')
					? data.instagramHandle.substring(1)
					: data.instagramHandle,
				customFields: data.customFields
					.map(customField => {
						const customFieldData = mapCustomFieldData(
							customField.customFieldData,
						)
						return {
							id: customField.customFieldId,
							contactCustomFieldId: customField.contactCustomFieldId,
							data: customFieldData,
						}
					})
					.filter(
						customField =>
							!isObjectEmpty(customField.data) && customField.data?.value,
					),
			}
		}),
		async: true,
	})
	try {
		if (submission.status !== 'success') {
			return data(
				{
					status: 'error',
					result: submission.reply(),
				} as const,
				{
					headers: await createToastHeaders({
						status: 'error',
						description: 'Please fill in all required fields and try again',
					}),
				},
			)
		}

		const submissionData = submission.value
		const registrationSession = await registrationStorage.getSession(
			request.headers.get('cookie'),
		)
		const guestId = registrationSession.get(id) as string | null
		const token = submissionData.token
		const email = submissionData.email?.trim()?.toLowerCase()
		const {client, ticketPriceCents, ticketCurrency} = event
		const {stripeAccount} = client
		const isPaidEvent = getIsPaidEvent(event, client)
		const existingGuest =
			token || guestId || email
				? await prisma.guest.findFirst({
						where: {
							...(token
								? {token}
								: guestId
									? {id: guestId}
									: {contact: {clientId: event.client.id, email}}),
							eventId: id,
						},
						select: {
							id: true,
							token: true,
							contact: {
								select: {
									id: true,
									firstName: true,
									lastName: true,
									email: true,
									contactCustomFields: {
										select: {
											data: true,
											customField: {
												select: {
													id: true,
													name: true,
													defaultData: true,
													datatype: true,
												},
											},
										},
									},
								},
							},
						},
					})
				: null

		invariantResponse(event, 'Event not found', {status: 404})

		const soldOut =
			!existingGuest &&
			event.capacity !== null &&
			event._count.guests >= event.capacity
		if (soldOut)
			return data(
				{
					status: 'error',
					result: submission.reply(),
				} as const,
				{
					headers: await createToastHeaders({
						status: 'error',
						description: "We're sorry, but this event is sold out",
					}),
				},
			)

		const now = toZonedTime(new Date(), event.timezone)
		const endDate = toZonedTime(event.endDate, event.timezone)
		const past = isAfter(now, endDate)
		if (past) {
			return data(
				{
					status: 'error',
					result: submission.reply({formErrors: ['This event has ended']}),
				} as const,
				{
					headers: await createToastHeaders({
						status: 'error',
						description: 'This event has ended',
					}),
				},
			)
		}

		const template = await prisma.template.findFirst({
			where: {
				eventId: event.id,
				type: event.waitlistEnabledAt
					? TemplateType.WAITLIST
					: TemplateType.CONFIRMATION,
				channel: Channel.EMAIL,
			},
			select: {
				id: true,
				body: true,
				rawBody: true,
				subject: true,
				previewText: true,
				type: true,
				emailAccount: {
					select: {
						id: true,
						email: true,
						accountId: true,
						user: {
							select: {
								firstName: true,
								lastName: true,
							},
						},
					},
				},
			},
		})
		const existingContact =
			existingGuest?.contact?.email !== email
				? await findExistingContact({
						clientId: event?.client.id,
						email: email,
						select: {
							id: true,
						},
					})
				: null

		const guest = await prisma.$transaction(async tx => {
			const contact = await upsertContact({
				tx,
				clientId: event.client.id,
				existingContact,
				email: existingGuest?.contact?.email || email,
				create: {
					email,
					firstName: submissionData.firstName,
					lastName: submissionData.lastName,
					birthdate: submissionData.birthdate,
					instagramHandle: submissionData.instagramHandle,
					phone: submissionData.phone,
					description: submissionData.description,
					client: {connect: {id: event.client.id}},
				},
				update: {
					email,
					firstName: submissionData.firstName,
					lastName: submissionData.lastName,
					birthdate: submissionData.birthdate,
					instagramHandle: submissionData.instagramHandle,
					phone: submissionData.phone,
					description: submissionData.description,
				},
				select: {
					id: true,
				},
			})

			await Promise.all(
				submissionData.customFields.map(customField => {
					return tx.contactCustomField.upsert({
						where: {
							customFieldId_contactId: {
								customFieldId: customField.id,
								contactId: contact.id,
							},
						},
						create: {
							customFieldId: customField.id,
							data: customField.data,
							contactId: contact.id,
						},
						update: {
							data: customField.data,
						},
					})
				}),
			)

			if (existingGuest?.id) {
				return await tx.guest.update({
					where: {id: existingGuest.id, eventId: event.id},
					data: {
						...(existingContact?.id ? {contactId: contact.id} : {}),
						rsvp: submissionData.rsvp,
						rsvpedAt: new Date(),
						consentedToTermsAt: submissionData.consent ? new Date() : null,
						consentedToMarketingAt: submissionData.marketingConsent
							? new Date()
							: null,
					},
					select: {
						id: true,
						reviewStatus: true,
						token: true,
						rsvp: true,
						payments: {
							where: {
								status: StripePaymentIntentStatusSchema.Values.succeeded,
								eventId: event.id,
							},
							select: {id: true},
						},
						contact: {
							select: {
								id: true,
								email: true,
								firstName: true,
								lastName: true,
								contactCustomFields: {
									select: {
										data: true,
										customField: {
											select: {
												id: true,
												name: true,
												defaultData: true,
												datatype: true,
											},
										},
									},
								},
							},
						},
					},
				})
			}

			return await tx.guest.upsert({
				where: {
					eventId_contactId: {
						eventId: event.id,
						contactId: contact.id,
					},
				},
				create: {
					eventId: event.id,
					contactId: contact.id,
					rsvp: submissionData.rsvp,
					channel: Channel.EMAIL,
					rsvpedAt: new Date(),
					consentedToTermsAt: submissionData.consent ? new Date() : null,
					consentedToMarketingAt: submissionData.marketingConsent
						? new Date()
						: null,
				},
				update: {
					rsvp: submissionData.rsvp,
					consentedToTermsAt: submissionData.consent ? new Date() : null,
					consentedToMarketingAt: submissionData.marketingConsent
						? new Date()
						: null,
				},
				select: {
					id: true,
					token: true,
					reviewStatus: true,
					rsvp: true,
					payments: {
						where: {
							status: StripePaymentIntentStatusSchema.Values.succeeded,
							eventId: event.id,
						},
						select: {id: true},
					},
					contact: {
						select: {
							id: true,
							firstName: true,
							lastName: true,
							email: true,
							contactCustomFields: {
								select: {
									data: true,
									customField: {
										select: {
											id: true,
											name: true,
											defaultData: true,
											datatype: true,
										},
									},
								},
							},
						},
					},
				},
			})
		})

		registrationSession.set(event.id, guest.id)
		trackRegistrationWithCustomerIo({
			email: submissionData.email,
			firstName: submissionData.firstName,
			lastName: submissionData.lastName,
			guestId: guest.id,
			eventId: event.id,
			eventName: event.title,
			rsvp: submissionData.rsvp,
			client: event.client,
		})
		trackOpEvent(`${event.id}_register_submit_success`, {request})

		if (
			event.templates.length > 0 &&
			(!event.waitlistEnabledAt ||
				(event.waitlistEnabledAt &&
					guest.reviewStatus === ReviewStatus.APPROVED))
		) {
			void upsertCommunicationTask.batchTrigger(
				event.templates.map(template => ({
					payload: {
						guestId: guest.id,
						templateId: template.id,
					},
				})),
			)
		}

		if (isPaidEvent && guest.payments.length === 0) {
			return redirectToCheckoutSession({
				ticketCurrency: ticketCurrency!,
				ticketPriceCents: ticketPriceCents!,
				eventId: event.id,
				clientId: client.id,
				eventTitle: event.title,
				clientSlug: event.client.slug,
				guestId: guest.id,
				contactId: guest.contact.id,
				guestEmail: guest.contact.email ?? undefined,
				stripeAccountId: stripeAccount!.stripeId,
				submission,
				registrationSession,
			})
		}

		if (template && !existingGuest?.id && guest.rsvp === Rsvp.YES) {
			const {
				response,
				rawBody,
				renderedHtml,
				subject,
				previewText,
				communicationId,
			} = await sendWaitlistAutomatedEmail({
				template,
				event,
				guest,
			})

			if (response && 'error' in response) {
				captureException(response.error)
			} else if (response && 'messageId' in response) {
				await prisma.communication.update({
					where: {id: communicationId},
					data: {
						messageId: response.messageId,
						body: renderedHtml,
						rawBody,
						subject,
						previewText,
					},
				})
			}
		}

		const showPostRegistrationModal =
			!past && !soldOut && guest.rsvp !== Rsvp.NO
		const redirectUrl =
			event.form?.redirectTo ??
			`/events/p/${event.id}${showPostRegistrationModal ? '?post-registration=true' : ''}`
		return await redirectWithToast(
			redirectUrl,
			{
				status:
					guest.reviewStatus === ReviewStatus.REJECTED ? 'warning' : 'success',
				title: 'Thank you for registering',
				description: generateToastDescription({
					rsvp: submissionData.rsvp,
					waitlistEnabled: !!event.waitlistEnabledAt,
					reviewStatus: guest.reviewStatus,
				}),
			},
			{
				headers: {
					'Set-cookie':
						await registrationStorage.commitSession(registrationSession),
				},
			},
		)
	} catch (error) {
		if (error instanceof Response) throw error
		captureException(error)
		if (
			error instanceof PrismaClientKnownRequestError &&
			error.code === 'P2002' &&
			error.meta?.modelName === 'Guest' &&
			Array.isArray(error.meta?.target) &&
			error.meta.target.includes('eventId') &&
			error.meta.target.includes('contactId')
		) {
			return data(
				{
					status: 'error',
					result: submission.reply({
						formErrors: ['Email already registered'],
					}),
				} as const,
				{
					headers: await createToastHeaders({
						status: 'error',
						title: 'Email already registered',
						description:
							'Someone has already registered with this email address',
					}),
				},
			)
		}
		return data(
			{
				status: 'error',
				result: submission.reply({
					formErrors: ['Something went wrong'],
				}),
			} as const,
			{
				headers: await createToastHeaders({
					status: 'error',
					title: 'Something went wrong',
					description: "We couldn't register you for this event",
				}),
			},
		)
	}
}

export default function Register({
	loaderData,
	actionData,
}: Route.ComponentProps) {
	const {customFields, registered, guest, isPaidEvent} = loaderData
	useLogPathView()
	const startedFillingRef = useRef(false)
	const isSubmittingRef = useRef(false)
	const [event, setEvent] = useState<Awaited<
		typeof loaderData.deferredEvent
	> | null>(null)
	useEffect(() => {
		loaderData.deferredEvent.then(setEvent)
	}, [loaderData.deferredEvent])
	const eventConfig = event?.eventConfig
	const form = event?.form

	const eventLogoAdded = !!event?.logo
	const eventLogoUrl = event?.logo?.variants[0]?.url

	const FormSchema = generateDynamicSchema(form?.steps ?? [], customFields)
	const [formStepNumber, setFormStepNumber] = useQueryState(
		'step',
		parseAsInteger,
	)
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)

	const formFields = form?.steps.flatMap(step => step.fields) ?? []
	const formCustomFields = formFields.filter(
		field => field.customFieldId !== null,
	)

	function handleFieldChange() {
		if (!startedFillingRef.current) {
			startedFillingRef.current = true
		}
	}

	useEffect(() => {
		if (actionData?.status === 'error') {
			setFormStepNumber(null)
			isSubmittingRef.current = false
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [actionData])

	const debouncedErrorToast = useDebouncedCallback(toast.error, 500)

	const [formKey, setFormKey] = useState(0)

	useEffect(() => {
		if (actionData?.status !== 'error') {
			setFormKey(prev => prev + 1)
		}
	}, [actionData])

	const [conformForm, conformFields] = useForm({
		id: `register-form-${event?.id}-${formKey}`,
		lastResult: actionData?.status === 'error' ? actionData?.result : undefined,
		constraint: getZodConstraint(FormSchema),
		onValidate({formData}) {
			const submission = parseWithZod(formData, {schema: FormSchema})
			if (submission.status !== 'success') {
				debouncedErrorToast('Please fill in all required fields and try again')
				isSubmittingRef.current = false
			}
			return submission
		},
		defaultValue: {
			email: guest?.contact?.email ?? '',
			firstName: guest?.contact?.firstName ?? '',
			lastName: guest?.contact?.lastName ?? '',
			phone_full: guest?.contact?.phone ?? '',
			rsvp: guest?.rsvp ?? Rsvp.YES,
			birthdate: guest?.contact?.birthdate ?? '',
			phone: guest?.contact?.phone ?? '',
			instagramHandle: guest?.contact?.instagramHandle ?? '',
			company: {
				id: guest?.contact?.company?.id ?? '',
				name: guest?.contact?.company?.name ?? '',
			},
			companyPosition: guest?.contact?.companyPosition ?? '',
			linkedinProfileUrl: guest?.contact?.linkedinProfileUrl ?? '',
			description: guest?.contact?.description ?? '',
			customFields: formCustomFields.map(field => {
				const matchedCustomField = customFields.find(
					({id}) => id === field.customFieldId,
				)!
				const contactCustomField = guest?.contact?.contactCustomFields.find(
					contactCustomField =>
						contactCustomField.customFieldId === field.customFieldId,
				)
				return {
					id: field.customFieldId as string,
					name: field.name,
					customFieldId: field.customFieldId as string,
					customFieldData: parseCustomFieldData({
						id: matchedCustomField.id,
						defaultData:
							contactCustomField?.data ?? matchedCustomField.defaultData,
						datatype: matchedCustomField.datatype,
					}),
				} as z.infer<typeof CustomFieldFormFieldSchema>
			}),
		},
	})

	const customFieldsFieldList = conformFields.customFields.getFieldList()

	const titleEventConfigProps = getEventConfigComponentProps({
		type: 'title',
		eventConfig,
	})

	const headerEventConfigProps = getEventConfigComponentProps({
		type: 'header',
		eventConfig,
	})

	const buttonEventConfigProps = getEventConfigComponentProps({
		type: 'button',
		eventConfig,
	})

	useEffect(() => {
		const handleUnload = () => {
			if (event?.id && startedFillingRef.current && !isSubmittingRef.current) {
				trackOpClientEvent(`${event.id}_register_abandoned`)
			}
		}

		window.addEventListener('beforeunload', handleUnload)
		return () => {
			handleUnload()
			window.removeEventListener('beforeunload', handleUnload)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [])

	return form ? (
		<>
			<ArticleContainer>
				<div className="flex w-full justify-between">
					<BackLink
						to={`/events/p/${event.id}`}
						className={cn('mb-3', {
							'hover:opacity-85': eventConfig?.bgColor,
						})}
						style={{
							color: eventConfig?.bgColor
								? getContrastingColor(eventConfig.bgColor, 'high')
								: '',
						}}
					>
						Back to Event Page
					</BackLink>
					<p
						className="font-heading text-sm"
						style={{
							color: eventConfig?.bgColor
								? getContrastingColor(eventConfig.bgColor, 'high')
								: '',
						}}
					>
						<TruncatedText text={event.title} maxLength={30} />
					</p>
				</div>
				<EventLogo
					eventId={event.id}
					eventLogoAdded={eventLogoAdded}
					eventConfig={eventConfig}
					eventLogoUrl={eventLogoUrl}
				/>
				<Form {...getFormProps(conformForm)} method="POST">
					{form.steps.length > 1 ? (
						<div className="mt-2 flex w-full items-center justify-center gap-x-6">
							{form.steps.map(step => (
								<Tooltip key={`form-step-button-${step.id}`}>
									<TooltipTrigger asChild>
										<button
											type="button"
											className={cn(
												'relative size-6 rounded-full border-2 border-primary text-secondary after:bg-inherit',
												{
													"after:absolute after:right-0 after:top-1/2 after:h-[2px] after:w-7 after:-translate-y-1/2 after:translate-x-full after:content-['']":
														step.number < form.steps.length,
													'!border-transparent bg-inherit text-white after:bg-inherit':
														step.number < (formStepNumber ?? 1),
												},
												(formStepNumber ?? 1) === step.number
													? '!border-transparent bg-primary text-white'
													: '',
											)}
											onClick={() => setFormStepNumber(step.number)}
											style={{
												backgroundColor:
													(formStepNumber ?? 1) === step.number ||
													step.number < (formStepNumber ?? 1)
														? eventConfig?.accentColor
														: '',
												borderColor: eventConfig?.accentColor,
												color:
													((formStepNumber ?? 1) === step.number ||
														step.number < (formStepNumber ?? 1)) &&
													eventConfig?.accentColor
														? getContrastingColor(
																eventConfig.accentColor,
																'high',
															)
														: eventConfig?.bgColor
															? getContrastingColor(eventConfig.bgColor, 'low')
															: '',
											}}
										>
											{step.number}
										</button>
									</TooltipTrigger>
									<TooltipContent>Go to step {step.number}</TooltipContent>
								</Tooltip>
							))}
						</div>
					) : null}
					{form.steps.map(step => (
						<div
							key={`step-fields-${step.id}`}
							className={cn('my-4 flex flex-col gap-y-2', {
								hidden: step.number !== (formStepNumber ?? 1),
							})}
						>
							<h1
								className={cn(
									titleEventConfigProps.className,
									'font-unbounded',
								)}
								{...titleEventConfigProps.props}
							>
								{step.title}
							</h1>
							<h2
								className={
									(cn(titleEventConfigProps.className),
									'font-heading text-lg !font-normal normal-case')
								}
								{...titleEventConfigProps.props}
							>
								<span>Hosted by {event?.client.name ?? 'Localista'}</span>
							</h2>
							<div id={`step-${step.number}-fields`}>
								{step.fields
									.sort((a, b) => a.order - b.order)
									.map(field => {
										const conformCoreField = conformFields[
											field.name as keyof typeof conformFields
										] as FieldMetadata<any>
										return (
											<RegistrationFormField
												field={field}
												errors={
													!field.customFieldId
														? conformCoreField.errors
														: undefined
												}
												onChange={handleFieldChange}
												key={`field-${field.id}`}
												inputProps={
													!field.customFieldId
														? getInputProps(conformCoreField, {
																type:
																	field.name === 'birthdate'
																		? 'date'
																		: field.name === 'rsvp'
																			? 'hidden'
																			: 'text',
															})
														: {}
												}
												customFieldMetaData={customFieldsFieldList.find(
													f => f.value?.id === field.customFieldId,
												)}
												inputStyle={{
													color: eventConfig?.textColor,
													backgroundColor: eventConfig?.bgColor
														? shiftHexColor(eventConfig.bgColor)
														: '',
													borderColor: eventConfig?.bgColor
														? shiftHexColor(eventConfig.bgColor, 50)
														: '',
												}}
												buttonStyle={{
													color: eventConfig?.btnColor
														? getContrastingColor(
																eventConfig?.btnColor,
																'very high',
															)
														: '',
													backgroundColor: eventConfig?.btnColor
														? shiftHexColor(eventConfig.btnColor)
														: '',
												}}
												labelProps={{
													...headerEventConfigProps.props,
												}}
												mode="default"
											/>
										)
									})}
							</div>
							<div
								className={cn({
									'mt-6': form.marketingConsentUrl || form.termsConsentUrl,
								})}
							>
								{step.number < form.steps.length ? (
									<Button
										type="button"
										className={cn(
											buttonEventConfigProps.className,
											'!mb-0 w-full',
										)}
										onClick={() => {
											if ((formStepNumber ?? 1) + 1 <= form.steps.length) {
												setFormStepNumber((formStepNumber ?? 1) + 1)
											}
										}}
										{...{
											...buttonEventConfigProps.props,
											style: {
												...buttonEventConfigProps.props.style,
												color: eventConfig?.btnColor
													? getContrastingColor(eventConfig.btnColor)
													: '',
											},
										}}
									>
										Next step
									</Button>
								) : step.number === form.steps.length ? (
									<>
										{form.marketingConsentUrl ? (
											<div className="mb-4">
												<Label
													{...headerEventConfigProps.props}
													required={form.marketingConsentRequired}
												>
													Marketing agreement
												</Label>
												<div className="mt-2 flex items-center gap-x-2">
													<Checkbox
														required
														{...getInputProps(conformFields.marketingConsent, {
															type: 'hidden',
														})}
														type="button"
													/>
													<p
														className="text-sm"
														style={{color: eventConfig?.textColor}}
													>
														{form.marketingConsentText ? (
															<>
																{form.marketingConsentText}{' '}
																<Link
																	to={form.marketingConsentUrl}
																	target="_blank"
																	className="text-primary hover:opacity-85"
																	rel="noreferrer"
																>
																	View here
																</Link>
															</>
														) : (
															<>
																Agree to the{' '}
																<Link
																	to={form.marketingConsentUrl}
																	target="_blank"
																	className="text-primary hover:opacity-85"
																	rel="noreferrer"
																>
																	marketing conditions
																</Link>
															</>
														)}
													</p>
												</div>
												<ErrorList
													errors={conformFields.marketingConsent.errors}
												/>
											</div>
										) : null}
										{form.termsConsentUrl ? (
											<div className="mb-4">
												<Label
													{...headerEventConfigProps.props}
													required={form.termsConsentRequired}
												>
													Terms & conditions
												</Label>
												<div className="mt-2 flex items-center gap-x-2">
													<Checkbox
														required
														{...getInputProps(conformFields.consent, {
															type: 'hidden',
														})}
														type="button"
													/>
													<p
														className="text-sm"
														style={{color: eventConfig?.textColor}}
													>
														{form.termsConsentText ? (
															<>
																{form.termsConsentText}{' '}
																<Link
																	to={form.termsConsentUrl}
																	target="_blank"
																	className="text-primary hover:opacity-85"
																	rel="noreferrer"
																>
																	View here
																</Link>
															</>
														) : (
															<>
																By checking the box you agree to the{' '}
																<Link
																	to={form.termsConsentUrl}
																	target="_blank"
																	className="text-primary hover:opacity-85"
																	rel="noreferrer"
																>
																	terms & conditions
																</Link>
															</>
														)}
													</p>
												</div>
												<ErrorList errors={conformFields.consent.errors} />
											</div>
										) : null}
										<RsvpField
											inputProps={getInputProps(conformFields.rsvp, {
												type: 'hidden',
											})}
											buttonStyle={{
												backgroundColor: eventConfig?.btnColor,
												color: eventConfig?.btnColor
													? getContrastingColor(
															eventConfig.btnColor,
															'very high',
														)
													: '',
											}}
										/>
										<div className="flex flex-col gap-2 sm:flex-row sm:items-center">
											<Button
												type="submit"
												disabled={isPending}
												className={cn(
													buttonEventConfigProps.className,
													'flex-1 sm:order-2',
												)}
												{...{
													...buttonEventConfigProps.props,
													style: {
														...buttonEventConfigProps.props.style,
														color: eventConfig?.btnColor
															? getContrastingColor(
																	eventConfig.btnColor,
																	'very high',
																)
															: '',
													},
												}}
												onClick={() => {
													trackOpClientEvent(
														`${event.id}_register_submit_click`,
													)
													isSubmittingRef.current = true
												}}
												loading={isLoading}
											>
												{registered
													? 'Update my RSVP'
													: (form.submitButtonText ??
														(isPaidEvent &&
														event.ticketPriceCents &&
														event.ticketCurrency
															? `Buy ticket - ${event.ticketPriceCents / 100} ${event.ticketCurrency}`
															: 'RSVP'))}
											</Button>
											{form.steps.length > 1 ? (
												<Button
													type="button"
													variant="default"
													className="flex-1"
													onClick={() => {
														setFormStepNumber((formStepNumber ?? 1) - 1)
													}}
												>
													Previous step
												</Button>
											) : null}
										</div>
									</>
								) : null}
							</div>
						</div>
					))}
				</Form>
			</ArticleContainer>
		</>
	) : null
}
