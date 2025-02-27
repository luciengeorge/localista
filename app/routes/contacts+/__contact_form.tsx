import {
	getFormProps,
	getInputProps,
	getTextareaProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {AtIcon} from '@hugeicons/react'
import {
	Channel,
	CustomFieldDataType,
	Prisma,
	type Contact,
	type ContactCustomField,
	type ContactImage,
	type ContactImageVariant,
	type ContactTag,
	type CustomField,
	type Guest,
	type Tag,
} from '@prisma/client'
import {type ActionFunctionArgs} from '@remix-run/node'
import {
	Link,
	data,
	useFetcher,
	useLoaderData,
	useLocation,
	useParams,
} from '@remix-run/react'
import {AnimatePresence, motion} from 'motion/react'
import {parseAsInteger, useQueryState} from 'nuqs'
import {useCallback, useEffect, useMemo, useState} from 'react'
import {isValidPhoneNumber} from 'react-phone-number-input'
import 'react-phone-number-input/style.css'
import {useSpinDelay} from 'spin-delay'


import type {
	GetCrmContactRequest,
	GetCrmLeadRequest,
	GetMartechMemberRequest,
	UpdateCrmContactRequest,
	UpdateCrmLeadRequest,
	UpdateMartechMemberRequest,
} from '@unified-api/typescript-sdk/sdk/models/operations'
import type {
	CrmContact,
	CrmLead,
	MarketingMember,
} from '@unified-api/typescript-sdk/sdk/models/shared'
import IntlTelInput from 'intl-tel-input/react'
import pluralize from 'pluralize'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {serverOnly$} from 'vite-env-only/macros'
import {z} from 'zod'
import {ContactCustomFieldFieldset} from '~/components/contact_custom_field_fieldset'
import {
	ContactTextScanner,
	type ParseTextMatch,
} from '~/components/contact_text_scanner'
import {ErrorList, Field, TextareaField} from '~/components/forms'
import {GuestPlusOneForm} from '~/components/guest_plus_one_form'
import {InputErrorWrapper} from '~/components/input_error_wrapper'
import RatingInput from '~/components/rating_input'
import {Spinner} from '~/components/spinner'
import {Button} from '~/components/ui/button'
import {INPUT_CLASSNAMES} from '~/components/ui/input'
import {Label} from '~/components/ui/label'
import {ResponsiveSheetFooter} from '~/components/ui/responsive-sheet'
import {Separator} from '~/components/ui/separator'
import {Switch} from '~/components/ui/switch'
import {useHydrated} from '~/hooks/use-hydrated'
import {PROD_DOMAIN} from '~/root'
import {type loader as loaderConnection} from '~/routes/api+/oauth+/connection'
import {type LoaderReturnType as LoaderReturnTypeGuest} from '~/routes/events+/$id+/guests+/$guestId+'
import {type loader as loaderGuestEdit} from '~/routes/events+/$id+/guests+/$guestId+/edit'
import {setAppsignalError} from '~/utils/appsignal.server'
import {requireUser} from '~/utils/auth.server'
import {EmailSchema, NameSchema} from '~/utils/auth_schemas'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {
	mapCustomFieldData,
	parseCustomFieldData,
} from '~/utils/custom_field/custom_field'
import {CustomFieldFormFieldSchema} from '~/utils/custom_field/schema'
import {prisma} from '~/utils/db.server'
import {validatePostRequest} from '~/utils/forms.server'
import {upsertGuest} from '~/utils/guests.server'
import {
	cn,
	formatDateString,
	getParsedPhoneNumber,
	getReferrerRoute,
	isFieldHidden,
	isObjectEmpty,
} from '~/utils/misc'
import {getData} from '~/utils/response.server'
import {unified} from '~/utils/unified.server'
import {serialize} from '../contacts'
import {serialize as serializeGuests} from '../events+/$id+/guests'

export const ContactFormSchema = z.object({
	preferredCommunicationChannel: z
		.nativeEnum(Channel)
		.optional()
		.default(Channel.EMAIL),
	email: EmailSchema,
	firstName: NameSchema,
	lastName: NameSchema,
	birthdate: z.string().optional(),
	phone: z.string().optional(),
	instagramHandle: z.string().optional(),
	description: z.string().optional(),
	rating: z.number().optional(),
	customFields: z.array(CustomFieldFormFieldSchema),
	eventId: z.string().optional(),
	phone_full: z.string().optional(),
	checkIn: z
		.string()
		.optional()
		.transform(value => value === 'true'),
})

export type EditableContact = Omit<
	Contact,
	'createdAt' | 'updatedAt' | 'accountId'
> & {
	image:
		| (Pick<ContactImage, 'id'> & {
				variants: Array<Pick<ContactImageVariant, 'url'>>
		  })
		| null
} & {
	contactTags: Array<
		Pick<ContactTag, 'id'> & {
			tag: Pick<Tag, 'name'>
		}
	>
} & {
	contactCustomFields: Array<
		Pick<ContactCustomField, 'id' | 'data' | 'contactId' | 'customFieldId'>
	>
}

export const action = serverOnly$(async function ({
	request,
	params,
}: ActionFunctionArgs) {
	const {client, user} = await requireUser(request)
	const formData = await validatePostRequest(request)

	const contactId = params.id
	try {
		const submission = await parseWithZod(formData, {
			schema: ContactFormSchema.transform(async (data, ctx) => {
				const event = data.eventId
					? await prisma.event.findUnique({
							where: {id: data.eventId, clientId: client.id},
							select: {id: true, clientId: true},
						})
					: null
				if (data.eventId && !event) {
					ctx.addIssue({
						path: [''],
						message: 'Event not found',
						code: z.ZodIssueCode.custom,
					})
					return z.NEVER
				}
				const existingContact = contactId
					? await prisma.contact.findUnique({
							where: {id: contactId, clientId: client.id},
							select: {id: true, email: true, instagramHandle: true},
						})
					: await prisma.contact.findFirst({
							where: {
								clientId: client.id,
								OR: [
									{email: data.email},
									{
										instagramHandle: data.instagramHandle || null,
										NOT: {instagramHandle: null},
									},
								],
							},
							select: {
								id: true,
								email: true,
								instagramHandle: true,
							},
						})
				if (
					data.phone &&
					data.phone_full &&
					!isValidPhoneNumber(data.phone_full)
				) {
					ctx.addIssue({
						path: ['phone'],
						message: 'Invalid phone number',
						code: z.ZodIssueCode.custom,
					})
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
									path: [
										'customFields',
										index,
										'customField',
										'possibleValues',
									],
									message: 'Select fields require at least one possible value.',
									code: z.ZodIssueCode.custom,
								})
								return z.NEVER
							}
							break
						}
						case CustomFieldDataType.PHONE: {
							if (
								customFieldData.value &&
								(!customFieldData.value_full ||
									!isValidPhoneNumber(customFieldData.value_full))
							) {
								ctx.addIssue({
									path: ['customFields', index, 'customField', 'value'],
									message: 'Invalid phone number',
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
					event,
					description: data.description || '',
					instagramHandle: data.instagramHandle?.startsWith('@')
						? data.instagramHandle.substring(1)
						: data.instagramHandle,
					id: existingContact?.id || '__new_contact__',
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

		if (submission.status !== 'success') {
			return await getData({
				status: 'error',
				statusCode: 400,
				result: submission.reply(),
				toast: {
					description: 'Something went wrong',
				},
			} as const)
		}

		const {
			id,
			customFields,
			eventId,
			event,
			rating,
			checkIn: shouldCheckIn,
			phone_full,
			...rest
		} = submission.value

		const {
			status: prismaStatus,
			error: prismaError,
			guestId,
			prismaContactId,
		} = await prisma.$transaction(async tx => {
			try {
				const contact = await tx.contact.upsert({
					where:
						id === '__new_contact__'
							? {clientId_email: {clientId: client.id, email: rest.email}}
							: {id},
					create: {
						...rest,
						client: {connect: {id: client.id}},
					},
					update: rest,
					select: {
						id: true,
						preferredCommunicationChannel: true,
						crmId: true,
						crmModule: true,
						crmProvider: true,
					},
				})

				const guestId = await upsertGuest({
					tx,
					eventId: event?.id,
					contactId: contact.id,
					rating,
					reviewedById: user.id,
					shouldCheckIn,
				})

				if (contact.crmId) {
					const {crmConnection, crmProvider} = Object.fromEntries([
						...formData.entries(),
					])

					if (
						contact.crmProvider?.toLowerCase() === crmProvider &&
						client.preferences?.['syncCrm' as keyof typeof client.preferences] &&
						(crmConnection && contact.crmModule && contact.crmId)
					) {
		const connectionId = crmConnection as string
							const unifiedCaller: {
								[key: string]: {
									get: (
										params:
											| GetCrmLeadRequest
											| GetMartechMemberRequest
											| GetCrmContactRequest,
									) => Promise<CrmLead | MarketingMember | CrmContact>
									update: (
										params:
											| UpdateCrmLeadRequest
											| UpdateMartechMemberRequest
											| UpdateCrmContactRequest,
									) => Promise<CrmLead | MarketingMember | CrmContact>
								}
							} = {
								lead: {
									get: params => unified.crm.getCrmLead(params),
									update: params => unified.crm.updateCrmLead(params),
								},
								member: {
									get: params => unified.martech.getMartechMember(params),
									update: params => unified.martech.updateMartechMember(params),
								},
								contact: {
									get: params => unified.crm.getCrmContact(params),
									update: params => unified.crm.updateCrmContact(params),
								},
							}
							const result = await unifiedCaller[contact.crmModule].get({
								connectionId,
								id: contact.crmId,
								fields: ['name', 'emails'],
							})

							if (result) {
								const newName = `${submission.value.firstName.trim()} ${submission.value.lastName.trim()}`
								const emailIndex = result.emails?.findIndex(
									item => item.email?.toLowerCase() === submission.value.email,
								)
								const payload = {
									...(result.name === undefined ||
									newName.trim() !== result.name.trim()
										? {name: newName}
										: {}),
									...(result.emails === undefined
										? {emails: [{email: submission.value.email, type: 'OTHER'}]}
										: emailIndex === -1
											? {
													emails: result.emails.concat({
														email: submission.value.email,
														type: 'OTHER',
													}),
												}
											: {}),
								}

								if (Object.keys(payload).length) {
									await unifiedCaller[contact.crmModule].update({
										connectionId,
										id: contact.crmId,
										[contact.crmModule === 'lead' ||
										contact.crmModule === 'contact'
											? `crm${contact.crmModule[0].toUpperCase() + contact.crmModule.slice(1)}`
											: 'martechMember']: {...payload},
									})
								}
							}
					}
				}

				await Promise.all(
					customFields.map(customField => {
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
				return {prismaContactId: contact.id, guestId, status: 'success'}
			} catch (error) {
				console.error(error)
				if (
					error instanceof Prisma.PrismaClientKnownRequestError ||
					error instanceof Error
				) {
					return {prismaContactId: null, status: 'error', error}
				}
				setAppsignalError(error)
				throw error
			}
		})

		if (prismaStatus !== 'success') {
			return data({status: 'error', result: submission.reply()} as const, {
				status: 500,
				headers: await createToastHeaders({
					status: 'error',
					description: prismaError?.message ?? '',
					title: 'Error',
				}),
			})
		}

		const createMode = id === '__new_contact__'
		const referrerRoute = getReferrerRoute(request)
		const referrerUrl = referrerRoute
			? new URL(
					referrerRoute,
					process.env.NODE_ENV === 'production'
						? PROD_DOMAIN
						: 'http://localhost:3000',
				)
			: null
		const pathname = referrerUrl?.pathname?.includes('/edit')
			? referrerUrl?.pathname.replace(/\/edit\/?/, '')
			: guestId
				? `/events/${eventId}/guests/${guestId}`
				: `/contacts/${prismaContactId}`
		const searchParams = referrerUrl?.searchParams
		const redirectUrl = [pathname, searchParams?.toString()]
			.filter(Boolean)
			.join('?')

		return await redirectWithToast(redirectUrl, {
			status: 'success',
			description: `${event?.id ? 'Guest' : 'Contact'} ${createMode ? 'created' : 'updated'}  successfully`,
		})
	} catch (error) {
		setAppsignalError(error)
		return await getData({
			status: 'error',
			statusCode: 500,
		} as const)
	}
})

export function ContactForm({
	contact,
	guest,
	clientCustomFields,
	minimal = false,
	guestListFieldInfos = [],
}: {
	contact?: EditableContact
	clientCustomFields?: Pick<
		CustomField,
		'id' | 'name' | 'label' | 'datatype' | 'defaultData'
	>[]
	guest?: Pick<Guest, 'rating'>
	minimal?: boolean
	guestListFieldInfos?: LoaderReturnTypeGuest['guestListFieldInfos']
}) {
	const {client} = useLoaderData<typeof loaderGuestEdit>()
	const fetcherConnection = useFetcher<typeof loaderConnection>()
	const fetcher = useFetcher<typeof action>()
	const isHydrated = useHydrated()
	const phone = getParsedPhoneNumber(contact?.phone)
	const {pathname} = useLocation()
	const isGuest = pathname.includes('guests')
	const params = useParams()
	const eventId = isGuest ? params.id : undefined
	const {workshopId, sessionId, guestId} = params
	const [query] = useQueryState('q')
	const [page] = useQueryState('page', parseAsInteger.withDefault(1))
	const [tab] = useQueryState('tab')
	const [form, fields] = useForm({
		id: contact?.id
			? `edit-contact-${contact.id}${minimal ? '-minimal' : ''}`
			: `new-contact${minimal ? '-minimal' : ''}`,
		constraint: getZodConstraint(ContactFormSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: ContactFormSchema})
		},
		lastResult:
			fetcher.data?.status === 'error' ? fetcher.data.result : undefined,
		defaultValue: {
			preferredCommunicationChannel:
				contact?.preferredCommunicationChannel || Channel.EMAIL,
			email: contact?.email,
			firstName: contact?.firstName,
			lastName: contact?.lastName,
			birthdate: contact?.birthdate ? formatDateString(contact.birthdate) : '',
			description: contact?.description,
			rating: guest?.rating,
			phone: contact?.phone,
			instagramHandle: contact?.instagramHandle?.startsWith('@')
				? contact.instagramHandle.substring(1)
				: contact?.instagramHandle,
			customFields:
				clientCustomFields?.map(customField => {
					const contactCustomField = contact?.contactCustomFields?.find(
						contactCustomFieldData =>
							contactCustomFieldData.contactId === contact?.id &&
							contactCustomFieldData.customFieldId === customField.id,
					)

					const customFieldData = parseCustomFieldData({
						datatype: customField.datatype,
						defaultData: contact?.id
							? contactCustomField?.data || customField.defaultData
							: customField.defaultData,
						id: customField.id,
					})

					return {
						id: customField.id,
						customFieldId: customField.id,
						contactCustomFieldId: contactCustomField?.id,
						name: customField.label,
						customFieldData: {
							value:
								customFieldData.datatype === CustomFieldDataType.DATETIME
									? customFieldData.value?.slice(0, 16)
									: customFieldData.value?.toString(),
							datatype: customField.datatype,
							...(customFieldData.datatype === CustomFieldDataType.MONEY
								? {currency: customFieldData.currency}
								: {}),
							...(customFieldData.datatype === CustomFieldDataType.SELECT
								? {
										possibleValues: customFieldData.possibleValues,
									}
								: {}),
						},
					}
				}) || [],
			eventId,
		},
	})

	const isPending = fetcher.state !== 'idle'
	const isLoading = useSpinDelay(isPending)
	// const channelValues = getEnumValues(Channel)
	const phoneField = useInputControl(fields.phone)
	// const preferredCommunicationChannelField = useInputControl(
	// 	fields.preferredCommunicationChannel,
	// )
	const checkInField = useInputControl(fields.checkIn)
	const customFieldsFieldList = fields.customFields.getFieldList()

	const [fieldsAutoFilledCount, setFieldsAutoFilledCount] = useState(0)

	const badgeSyncCrm = useMemo(() => {
		if (!fetcherConnection.data) return ''
		if (fetcherConnection.data.status !== 'success') return ''
		if (!client.preferences?.['syncCrm' as keyof typeof client.preferences])
			return ''
		if (!contact?.crmId) return ''
		if (
			contact.crmProvider?.toLowerCase() !==
			fetcherConnection.data.connection?.providerName
		)
			return ''

		return `Sync with ${fetcherConnection.data.connection.providerName}`
	}, [fetcherConnection, client])

	const populateFormFromMatches = useCallback(
		(matches: ParseTextMatch[]) => {
			let localFieldAutoFilledCount = fieldsAutoFilledCount
			const customFieldIdLabels = customFieldsFieldList.map(cf => {
				const fieldMeta = cf.getFieldset()
				return {
					id: cf.id,
					label: fieldMeta.name.value ?? '',
				}
			})
			matches.forEach(match => {
				const fieldNameAsKey = match.fieldName as keyof typeof fields

				const matchingFieldId = match.customFieldId
					? customFieldIdLabels.find(
							cf => cf.label.toLowerCase() === match.fieldName,
						)?.id
					: fields[fieldNameAsKey]?.id

				if (matchingFieldId) {
					const input = document.getElementById(
						match.customFieldId
							? `${matchingFieldId}.customField.value`
							: matchingFieldId,
					) as (HTMLInputElement | HTMLTextAreaElement) | null

					if (input) {
						if (match.fieldName === 'phone') {
							phoneField.change(match.value)
						} else {
							input.value = match.value
						}

						if (!input.classList.contains('animate-border-pulse-green')) {
							input.classList.add('border', 'animate-border-pulse-green')
							localFieldAutoFilledCount++
						}
					}
				}
			})
			setFieldsAutoFilledCount(localFieldAutoFilledCount)
		},
		[customFieldsFieldList, fields, fieldsAutoFilledCount, phoneField],
	)

	useEffect(() => {
		const listener = (e: Event) => {
			const target = e.target as HTMLInputElement | HTMLTextAreaElement
			if (target.classList.contains('animate-border-pulse-green')) {
				target.classList.remove('border', 'animate-border-pulse-green')
				setFieldsAutoFilledCount(count => Math.max(count - 1, 0))
			}
		}

		const inputs = document.querySelectorAll(
			`#${form.id} input, #${form.id} textarea`,
		)

		inputs.forEach(i => {
			i.addEventListener('change', listener)
		})

		return () => {
			inputs.forEach(i => {
				i.removeEventListener('change', listener)
			})
		}
	}, [form])

	useEffect(() => {
		fetcherConnection.load('/api/oauth/connection')
	}, [])

	return (
		<>
			<div
				className={cn(
					'flex w-full items-center mb-3',
					guestId ? 'justify-between' : 'justify-end',
				)}
			>
				{/* {minimal || isFieldHidden(guestListFieldInfos, 'channel') ? null : (
					<div className="grid grid-cols-1 md:grid-cols-2 gap-x-10">
						<div className="order-2 md:order-1">
							<Label htmlFor={fields.preferredCommunicationChannel.id}>
								Preferred Communication Channel
							</Label>
							<div className="mt-2">
								<Select
									onValueChange={preferredCommunicationChannelField.change}
									value={preferredCommunicationChannelField.value}
								>
									<SelectTrigger
										className={cn({
											'!bg-[#62b02f]/30 !border-[#62b02f] [&_svg]:fill-[#62b02f] [&_svg]:!opacity-100 !outline-none !ring-0':
												preferredCommunicationChannelField.value ===
												Channel.WHATSAPP,
											'!bg-[#d25000]/30 !border-[#d25000] [&_path]:fill-[#d25000] [&_svg]:!opacity-100 !outline-none !ring-0':
												preferredCommunicationChannelField.value ===
												Channel.EMAIL,
											'!bg-[#ca87b4]/30 !border-[#ca87b4] [&_path]:fill-[#ca87b4] [&_svg]:!opacity-100 !outline-none !ring-0':
												preferredCommunicationChannelField.value ===
												Channel.INSTAGRAM,
											'!bg-[#2a54eb]/30 !border-[#2a54eb] [&_path]:fill-[#2a54eb] [&_svg]:!opacity-100 !outline-none !ring-0':
												preferredCommunicationChannelField.value ===
												Channel.TELEGRAM,
											'!bg-[#0b66c2]/30 !border-[#0b66c2] [&_path]:fill-[#0b66c2] [&_svg]:!opacity-100  !outline-none !ring-0':
												preferredCommunicationChannelField.value ===
												Channel.LINKEDIN,
											'!bg-black/30 !border-black [&_path]:fill-black [&_svg]:!opacity-100 !outline-none !ring-0':
												preferredCommunicationChannelField.value ===
												Channel.TWITTER,
											'!bg-red-600/30 !border-red-600 [&_path]:fill-red-600 [&_svg]:!opacity-100 !outline-none !ring-0':
												preferredCommunicationChannelField.value ===
												Channel.SMS,
										})}
									>
										<SelectValue placeholder="Select a channel" />
									</SelectTrigger>
									<SelectContent>
										{channelValues.map(channel => (
											<SelectItem
												className="text-secondary-950 group"
												value={channel}
												key={channel}
											>
												<div className="flex items-center gap-4">
													<div
														className={cn('size-4 rounded-full', {
															'bg-[#62b02f]': channel === Channel.WHATSAPP,
															'bg-[#d25000]': channel === Channel.EMAIL,
															'bg-[#ca87b4]': channel === Channel.INSTAGRAM,
															'bg-[#2a54eb]': channel === Channel.TELEGRAM,
															'bg-[#0b66c2]': channel === Channel.LINKEDIN,
															'bg-black': channel === Channel.TWITTER,
															'bg-red-600': channel === Channel.SMS,
														})}
													/>{' '}
													<span className="text-secondary-950">{channel}</span>
												</div>
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<InputErrorWrapper>
								<ErrorList
									errors={fields.preferredCommunicationChannel.errors}
								/>
							</InputErrorWrapper>
						</div>
					</div>
				)} */}
				{guestId ? <GuestPlusOneForm guestId={guestId} /> : null}
				<ContactTextScanner onMatches={populateFormFromMatches} />
				{fieldsAutoFilledCount > 0 ? (
					<p className="text-sm">
						<span className="text-success">
							{fieldsAutoFilledCount}{' '}
							{pluralize('field', fieldsAutoFilledCount)}
						</span>{' '}
						auto filled from scan
					</p>
				) : null}
			</div>
			<fetcher.Form
				method="POST"
				action={
					contact?.id ? `/api/contacts/${contact.id}/edit` : '/api/contacts/new'
				}
				{...getFormProps(form)}
				className={cn(
					'flex flex-col grow',
					minimal ? 'overflow-visible' : 'overflow-y-auto',
				)}
			>
				<AuthenticityTokenInput />
				<HoneypotInputs />
				<div
					className={cn(
						'grow px-1',
						minimal ? 'overflow-visible' : 'overflow-y-auto',
					)}
				>
					<input
						type="hidden"
						name="crmConnection"
						value={
							fetcherConnection.data?.status === 'success'
								? fetcherConnection.data.connection.providerId
								: undefined
						}
					/>
					<input
						type="hidden"
						name="crmProvider"
						value={
							fetcherConnection.data?.status === 'success'
								? fetcherConnection.data.connection.providerName
								: undefined
						}
					/>
					<input
						{...getInputProps(fields.preferredCommunicationChannel, {
							type: 'hidden',
						})}
					/>
					{eventId ? (
						<input
							{...getInputProps(fields.eventId, {type: 'hidden'})}
							defaultValue={eventId}
						/>
					) : null}
					{fieldsAutoFilledCount > 0 ? (
						<p className="text-sm">
							<span className="text-success">
								{fieldsAutoFilledCount}{' '}
								{pluralize('field', fieldsAutoFilledCount)}
							</span>{' '}
							auto filled from scan
						</p>
					) : null}
					<div className="grid grid-cols-1 md:grid-cols-2 gap-x-10">
						<Field
							inputProps={{
								...getInputProps(fields.firstName, {
									type: 'text',
								}),
								placeholder: 'John',
							}}
							labelProps={{
								htmlFor: fields.firstName.id,
								children: 'First name',
							}}
							errors={fields.firstName.errors}
							badgeCrmSync={badgeSyncCrm}
						/>
						<Field
							inputProps={{
								...getInputProps(fields.lastName, {type: 'text'}),
								placeholder: 'Smith',
							}}
							labelProps={{
								htmlFor: fields.lastName.id,
								children: 'Last name',
							}}
							errors={fields.lastName.errors}
							badgeCrmSync={badgeSyncCrm}
						/>
					</div>
					<div
						className={cn(
							'grid gap-x-10',
							isFieldHidden(guestListFieldInfos, fields.phone.name)
								? 'grid-cols-1'
								: 'grid-cols-1 md:grid-cols-2',
						)}
					>
						<Field
							inputProps={{
								...getInputProps(fields.email, {type: 'text'}),
								placeholder: 'John@gmail.com',
								required: true,
							}}
							labelProps={{
								htmlFor: fields.email.id,
								children: 'Email',
							}}
							errors={fields.email.errors}
							badgeCrmSync={badgeSyncCrm}
						/>
						{isFieldHidden(guestListFieldInfos, fields.phone.name) ? null : (
							<div>
								<div className="min-h-7">
									<Label htmlFor={fields.phone.id}>Phone</Label>
								</div>
								<div className="mt-2 [&>.iti]:w-full">
									{isHydrated ? (
										<IntlTelInput
											initialValue={phone?.number}
											inputProps={{
												...getInputProps(fields.phone, {type: 'text'}),
												className: cn(INPUT_CLASSNAMES, 'w-full'),
											}}
											initOptions={{
												nationalMode: true,
												initialCountry: phone?.country || 'auto',
												formatOnDisplay: true,
												formatAsYouType: true,
												hiddenInput: _telInputName => ({
													phone: 'phone_full',
												}),
												loadUtils: () =>
													// @ts-expect-error
													import('intl-tel-input/build/js/utils.js'),
												geoIpLookup: (success, failure) => {
													fetch('https://ipapi.co/json')
														.then(resp => resp.json())
														.then(json => {
															success(json.country_code)
														})
														.catch(failure)
												},
											}}
										/>
									) : (
										<input
											{...getInputProps(fields.phone, {type: 'text'})}
											className={cn(INPUT_CLASSNAMES, 'w-full')}
											disabled
										/>
									)}
								</div>
								<InputErrorWrapper>
									<ErrorList errors={fields.phone.errors} />
								</InputErrorWrapper>
							</div>
						)}
					</div>
					{minimal ? null : (
						<>
							<div
								className={cn(
									'grid gap-x-10',
									isFieldHidden(guestListFieldInfos, fields.birthdate.name) ||
										isFieldHidden(
											guestListFieldInfos,
											fields.instagramHandle.name,
										)
										? 'grid-cols-1'
										: 'grid-cols-1 md:grid-cols-2',
								)}
							>
								{isFieldHidden(
									guestListFieldInfos,
									fields.birthdate.name,
								) ? null : (
									<Field
										inputProps={{
											...getInputProps(fields.birthdate, {
												type: 'date',
											}),
											placeholder: '1999-01-01',
										}}
										labelProps={{
											htmlFor: fields.birthdate.id,
											children: 'Birthdate',
										}}
										errors={fields.birthdate.errors}
									/>
								)}
								{isFieldHidden(
									guestListFieldInfos,
									fields.instagramHandle.name,
								) ? null : (
									<Field
										inputProps={{
											...getInputProps(fields.instagramHandle, {
												type: 'text',
											}),
										}}
										labelProps={{
											htmlFor: fields.instagramHandle.id,
											children: 'Instagram Handle',
										}}
										errors={fields.instagramHandle.errors}
										prefix={<AtIcon className="size-5 text-primary" />}
									/>
								)}
							</div>
							{isFieldHidden(
								guestListFieldInfos,
								fields.description.name,
							) ? null : (
								<TextareaField
									textareaProps={{
										...getTextareaProps(fields.description),
										className: 'resize-none',
										placeholder: 'Jot something down here...',
									}}
									labelProps={{
										htmlFor: fields.description.id,
										children: 'Bio',
									}}
									errors={fields.description.errors}
								/>
							)}
							{!guest ||
							isFieldHidden(guestListFieldInfos, fields.rating.name) ? null : (
								<RatingInput
									{...getInputProps(fields.rating, {type: 'number'})}
								/>
							)}
							{customFieldsFieldList.length > 0 ? (
								<>
									<Separator className="mb-3" />
									{customFieldsFieldList.map(customField => (
										<ContactCustomFieldFieldset
											key={customField.key}
											fieldMetaData={customField}
											guestListFieldInfos={guestListFieldInfos}
											customFields={clientCustomFields}
										/>
									))}
								</>
							) : null}
						</>
					)}
					{!contact?.id && eventId ? (
						<>
							<div className="flex items-center gap-2">
								<input
									{...getInputProps(fields.checkIn, {type: 'hidden'})}
									defaultValue={checkInField.value}
								/>
								<Switch
									checked={checkInField.value === 'true'}
									onCheckedChange={value =>
										checkInField.change(value.toString())
									}
								/>
								<Label>Check them in?</Label>
							</div>
							<InputErrorWrapper>
								<ErrorList errors={fields.checkIn.errors} />
							</InputErrorWrapper>
						</>
					) : null}
				</div>
				<ResponsiveSheetFooter className="px-0 pb-0 pt-3 shrink-0">
					<div className="flex justify-end gap-3">
						{minimal ? null : (
							<Link
								className="inline-flex justify-center items-center rounded-md bg-white px-3 py-2 text-sm font-semibold !text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 sm:col-start-1 sm:mt-0"
								to={
									guestId
										? workshopId && sessionId
											? `/events/${eventId}/workshops/${workshopId}/sessions/${sessionId}/guests/${guestId}`
											: `/events/${eventId}/guests/${guestId}${serializeGuests({
													q: query,
													tab,
												})}`
										: isGuest
											? `/events/${eventId}/guests${serializeGuests({
													q: query,
													tab,
												})}`
											: contact?.id
												? `/contacts/${contact.id}${serialize({
														q: query,
														page,
													})}`
												: `/contacts${serialize({q: query, page})}`
								}
							>
								Cancel
							</Link>
						)}
						<Button
							disabled={isPending}
							className="transition-all"
							variant={
								Boolean(form.errors?.length) ||
								Boolean(fields.firstName.errors?.length) ||
								Boolean(fields.lastName.errors?.length) ||
								Boolean(fields.birthdate.errors?.length)
									? 'destructive'
									: 'primary'
							}
						>
							{contact ? 'Save' : 'Add'} {isGuest ? 'guest' : 'contact'}
							<AnimatePresence>
								{isLoading ? (
									<motion.div
										initial={{scale: 0}}
										animate={{scale: 1}}
										exit={{scale: 0}}
									>
										<Spinner active={isLoading} />
									</motion.div>
								) : null}
							</AnimatePresence>
						</Button>
					</div>
				</ResponsiveSheetFooter>
			</fetcher.Form>
		</>
	)
}
