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
	type CustomField,
	type Guest,
} from '@prisma/client'
import {useRealtimeRun} from '@trigger.dev/react-hooks'
import IntlTelInput from 'intl-tel-input/react'
import {AnimatePresence, motion} from 'motion/react'
import {parseAsBoolean, parseAsInteger, useQueryState} from 'nuqs'
import pluralize from 'pluralize'
import {useCallback, useEffect, useState} from 'react'
import {isValidPhoneNumber} from 'react-phone-number-input'
import {
	Link,
	data,
	useFetcher,
	useLocation,
	useParams,
	useSearchParams,
} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {serverOnly$} from 'vite-env-only/macros'
import {z} from 'zod'
import {ContactCompanyFieldset} from '~/components/contacts/company-fieldset'
import {ContactCustomFieldFieldset} from '~/components/contacts/contact_custom_field_fieldset'
import {EnrichmentProgress} from '~/components/enrichment-progress'
import {ErrorList, Field, TextAreaField} from '~/components/forms'
import {GuestPlusOneForm} from '~/components/guests/guests-list/guest-plus-one-form'
import {InputErrorWrapper} from '~/components/input_error_wrapper'
import {ContactAutofillScanner} from '~/components/ocr/contact_autofill_scanner'
import RatingInput from '~/components/rating_input'
import {Spinner} from '~/components/spinner'
import {Button} from '~/components/ui/button'
import {INPUT_CLASSNAMES} from '~/components/ui/input'
import {Label} from '~/components/ui/label'
import {ResponsiveSheetFooter} from '~/components/ui/responsive-sheet'
import {ScrollArea} from '~/components/ui/scroll-area'
import {Separator} from '~/components/ui/separator'
import {Switch} from '~/components/ui/switch'
import {useHydrated} from '~/hooks/use-hydrated'
import {PROD_DOMAIN} from '~/root'
import {type LoaderReturnType as LoaderReturnTypeGuest} from '~/routes/events+/$id+/guests+/$guestId+'
import {type enrichTask} from '~/tasks/enrich-task'
import {setAppsignalError} from '~/utils/analytics/appsignal.server'
import {requireUser} from '~/utils/auth/auth.server'
import {
	findExistingContact,
	upsertContact,
} from '~/utils/contacts/contacts.server'
import {
	ContactFormSchema,
	type EditableContact,
	type ExtractFieldsMatch,
} from '~/utils/contacts/schemas'
import {
	createToastHeaders,
	redirectWithToast,
} from '~/utils/cookies/toast.server'
import {
	mapCustomFieldData,
	parseCustomFieldData,
} from '~/utils/custom-field/custom_field'
import {prisma} from '~/utils/data/db.server'
import {formatDateString} from '~/utils/date-time/date-time'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {upsertGuest} from '~/utils/guests/guests.server'
import {
	cn,
	getParsedPhoneNumber,
	isFieldHidden,
	isObjectEmpty,
} from '~/utils/misc/misc'
import {uploadFromUrlToCloudflare} from '~/utils/providers/cloudflare.server'
import {getData} from '~/utils/web-http/response.server'
import {getReferrerRoute} from '~/utils/web-http/web'
import {serialize} from '../contacts'
import {serialize as serializeGuests} from '../events+/$id+/guests'
import type {Route} from './+types/new'

export const action = serverOnly$(async function ({
	request,
	params,
}: Route.ActionArgs) {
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
				const existingContact = await findExistingContact({
					clientId: client.id,
					contactId,
					email: data.email,
					instagramHandle: data.instagramHandle,
					select: {
						id: true,
						email: true,
						instagramHandle: true,
						image: {select: {id: true, cloudflareId: true}},
						ownerId: true,
					},
				})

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
									message: 'Value is required for money fields.',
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
					phone: data.phone_full || data.phone,
					event,
					description: data.description || '',
					instagramHandle: data.instagramHandle?.startsWith('@')
						? data.instagramHandle.substring(1)
						: data.instagramHandle,
					existingContact,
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
			existingContact,
			customFields,
			eventId,
			event,
			rating,
			crmProvider: _crmProvider,
			crmConnection: _crmConnection,
			checkIn: shouldCheckIn,
			phone_full: _phone_full,
			imageUrl,
			company,
			enrichmentId,
			...rest
		} = submission.value

		const {
			status: prismaStatus,
			error: prismaError,
			guest,
			contact,
		} = await prisma.$transaction(async tx => {
			try {
				const contact = await upsertContact({
					tx,
					clientId: client.id,
					existingContact,
					email: rest.email,
					create: {
						...rest,
						owner: {connect: {id: user.id}},
						client: {connect: {id: client.id}},
						...(company.name
							? {
									company: {
										connectOrCreate: {
											where: {
												name: company.name,
											},
											create: {
												name: company.name,
											},
										},
									},
								}
							: {}),
					},
					update: {
						...rest,
						...(company.name
							? {
									company: {
										connectOrCreate: {
											where: {name: company.name},
											create: {
												name: company.name,
											},
										},
									},
								}
							: {}),
					},
					select: {
						id: true,
						preferredCommunicationChannel: true,
						crmId: true,
						crmModule: true,
						crmProvider: true,
						ownerId: true,
						image: {
							select: {
								id: true,
								cloudflareId: true,
							},
						},
					},
				})

				if (!contact.ownerId) {
					await tx.contact.update({
						where: {id: contact.id},
						data: {ownerId: user.id},
					})
				}

				if (imageUrl) {
					const result = await uploadFromUrlToCloudflare(imageUrl)

					if (result.success && result.data.result) {
						const {id, uploaded, variants, filename, requireSignedURLs} =
							result.data.result
						if (contact.image?.id) {
							await tx.contactImage.delete({
								where: {id: contact.image.id},
							})
						}
						await tx.contactImage.create({
							data: {
								filename,
								cloudflareId: id,
								uploadedAt: uploaded ? new Date(uploaded) : new Date(),
								requiredSignedURLs: requireSignedURLs ?? false,
								contactId: contact.id,
								variants: {
									create: variants?.map(variant => ({url: variant})) ?? [],
								},
							},
						})
					}
				}

				const guest = await upsertGuest({
					tx,
					eventId: event?.id,
					contactId: contact.id,
					rating,
					reviewedById: user.id,
					shouldCheckIn,
				})

				if (
					existingContact?.id &&
					event?.id &&
					contact.id !== existingContact.id
				) {
					await tx.guest.delete({
						where: {
							eventId_contactId: {
								eventId: event.id,
								contactId: existingContact.id,
							},
						},
					})
				}

				const enrichment = enrichmentId
					? await tx.enrichment.findUnique({
							where: {
								id: enrichmentId,
							},
							select: {
								id: true,
								notes: true,
							},
						})
					: null
				if (enrichment?.id && guest?.id) {
					await tx.guestScan.update({
						where: {
							enrichmentId: enrichment.id,
						},
						data: {
							guestId: guest.id,
						},
					})

					await tx.guest.update({
						where: {
							id: guest.id,
						},
						data: {
							notes: [...new Set([enrichment.notes, guest.notes])]
								.filter(Boolean)
								.join('\n')
								.trim(),
						},
					})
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
				return {contact, guest, status: 'success'}
			} catch (error) {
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

		const referrerRoute = getReferrerRoute(request)
		const referrerUrl = referrerRoute
			? new URL(
					referrerRoute,
					process.env.NODE_ENV === 'production'
						? PROD_DOMAIN
						: 'http://localhost:3000',
				)
			: null
		const pathname =
			referrerUrl?.pathname?.includes('/edit') &&
			referrerUrl?.pathname?.includes('/sessions')
				? referrerUrl?.pathname.replace(/\/edit\/?/, '')
				: guest?.id
					? `/events/${eventId}/guests/${guest.id}`
					: contact?.id
						? `/contacts/${contact.id}`
						: '/contacts'
		const searchParams = referrerUrl?.searchParams
		const redirectUrl = [pathname, searchParams?.toString()]
			.filter(Boolean)
			.join('?')

		return await redirectWithToast(redirectUrl, {
			status: 'success',
			description: `${event?.id ? 'Guest' : 'Contact'} ${!existingContact ? 'created' : 'updated'}  successfully`,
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
	runId,
	accessToken,
}: {
	contact?: EditableContact
	clientCustomFields?: Pick<
		CustomField,
		'id' | 'name' | 'label' | 'datatype' | 'defaultData'
	>[]
	guest?: Pick<Guest, 'rating'>
	minimal?: boolean
	guestListFieldInfos?: LoaderReturnTypeGuest['guestListFieldInfos']
	runId?: string
	accessToken?: string
}) {
	const [enrichedContactId, setEnrichedContactId] = useState<string | null>(
		null,
	)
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
	const [showAllLeads] = useQueryState(
		'showAllLeads',
		parseAsBoolean.withDefault(false),
	)
	const [searchParams] = useSearchParams()
	const enrichmentId = searchParams.get('enrichmentId')
	const [detailsTab] = useQueryState('detailsTab')
	const {run} = useRealtimeRun<typeof enrichTask>(runId, {
		accessToken,
		enabled: !!runId,
	})
	const postEnrichmentGuestId =
		run?.output?.status === 'success'
			? run.output.result.guest?.id || guestId
			: guestId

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
			email: contact?.email || searchParams.get('email'),
			enrichmentId,
			firstName: contact?.firstName || searchParams.get('firstName'),
			lastName: contact?.lastName || searchParams.get('lastName'),
			birthdate: contact?.birthdate ? formatDateString(contact.birthdate) : '',
			description: contact?.description,
			linkedinProfileUrl:
				contact?.linkedinProfileUrl || searchParams.get('linkedinProfileUrl'),
			rating: guest?.rating,
			phone: contact?.phone || searchParams.get('phone'),
			instagramHandle: contact?.instagramHandle?.startsWith('@')
				? contact.instagramHandle.substring(1)
				: contact?.instagramHandle,
			companyPosition:
				contact?.companyPosition || searchParams.get('companyPosition'),
			company: {
				id: contact?.company?.id,
				name: contact?.company?.name || searchParams.get('companyName'),
			},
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
	const phoneField = useInputControl(fields.phone)
	const firstNameField = useInputControl(fields.firstName)
	const lastNameField = useInputControl(fields.lastName)
	const emailField = useInputControl(fields.email)
	const imageUrlField = useInputControl(fields.imageUrl)
	const linkedinProfileUrlField = useInputControl(fields.linkedinProfileUrl)
	const checkInField = useInputControl(fields.checkIn)
	const companyField = useInputControl(fields.companyPosition)
	const customFieldsFieldList = fields.customFields.getFieldList()
	const enrichmentResult =
		run?.output?.status === 'success' ? run.output.result : undefined

	const [fieldsAutoFilledCount, setFieldsAutoFilledCount] = useState(0)

	const populateFormFromMatches = useCallback(
		(matches: ExtractFieldsMatch[]) => {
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
		if (enrichmentResult) {
			if (enrichmentResult.firstName && !firstNameField.value) {
				firstNameField.change(enrichmentResult.firstName)
			}
			if (enrichmentResult.lastName && !lastNameField.value) {
				lastNameField.change(enrichmentResult.lastName)
			}
			if (enrichmentResult.contact.email && !emailField.value) {
				emailField.change(enrichmentResult.contact.email)
			}
			if (enrichmentResult.contact.companyPosition && !companyField.value) {
				companyField.change(enrichmentResult.contact.companyPosition)
			}
			if (
				enrichmentResult.enrichedData.photoUrls?.[0] &&
				!imageUrlField.value
			) {
				imageUrlField.change(enrichmentResult.enrichedData.photoUrls[0])
			}
			if (
				enrichmentResult.contact.linkedinProfileUrl &&
				!linkedinProfileUrlField.value
			) {
				linkedinProfileUrlField.change(
					enrichmentResult.contact.linkedinProfileUrl,
				)
			}
			if (enrichmentResult.contact.id && !enrichedContactId) {
				setEnrichedContactId(enrichmentResult.contact.id)
			}
			if (enrichmentResult.contact.phone && !phoneField.value) {
				phoneField.change(enrichmentResult.contact.phone)
			}
		}
	}, [
		emailField,
		enrichedContactId,
		firstNameField,
		imageUrlField,
		lastNameField,
		linkedinProfileUrlField,
		phoneField,
		companyField,
		enrichmentResult,
	])

	return (
		<>
			{runId && accessToken ? (
				<EnrichmentProgress runId={runId} accessToken={accessToken} />
			) : null}
			<div
				className={cn(
					'flex w-full items-center mb-3',
					postEnrichmentGuestId ? 'justify-between' : 'justify-end',
				)}
			>
				{postEnrichmentGuestId ? (
					<GuestPlusOneForm guestId={postEnrichmentGuestId} />
				) : null}
				<ContactAutofillScanner onMatches={populateFormFromMatches} />
			</div>
			<fetcher.Form
				method="POST"
				action={
					enrichedContactId || contact?.id
						? `/api/contacts/${enrichedContactId || contact?.id}/edit`
						: '/api/contacts/new'
				}
				{...getFormProps(form)}
				className={cn(
					'flex flex-col grow',
					minimal ? 'overflow-visible' : 'overflow-y-auto',
				)}
			>
				<ScrollArea>
					<>
						<AuthenticityTokenInput />
						<HoneypotInputs />
						{run?.output?.status === 'success' &&
						run?.output?.result?.contact?.image?.variants?.[0]?.url ? (
							<img
								src={run.output.result.contact.image.variants[0].url}
								alt={'Contact'}
								className="size-[50px] sm:size-[100px] border rounded-2xl sm:rounded-3xl mb-4"
							/>
						) : null}
						<div
							className={cn(
								'grow px-1',
								minimal ? 'overflow-visible' : 'overflow-y-auto',
							)}
						>
							<input
								{...getInputProps(fields.imageUrl, {
									type: 'hidden',
								})}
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
							{enrichmentId ? (
								<input
									{...getInputProps(fields.enrichmentId, {type: 'hidden'})}
									defaultValue={enrichmentId}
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
										placeholder: 'Enter the first name',
									}}
									labelProps={{
										htmlFor: fields.firstName.id,
										children: 'First name',
									}}
									errors={fields.firstName.errors}
								/>
								<Field
									inputProps={{
										...getInputProps(fields.lastName, {type: 'text'}),
										placeholder: 'Enter the last name',
									}}
									labelProps={{
										htmlFor: fields.lastName.id,
										children: 'Last name',
									}}
									errors={fields.lastName.errors}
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
										placeholder: 'Enter the email',
									}}
									labelProps={{
										htmlFor: fields.email.id,
										children: 'Email',
									}}
									errors={fields.email.errors}
								/>
								{isFieldHidden(guestListFieldInfos, fields.phone.name) ? (
									<input
										{...getInputProps(fields.phone, {type: 'hidden'})}
										disabled
									/>
								) : (
									<div>
										<div className="min-h-6">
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
														useFullscreenPopup: false,
														loadUtils: () =>
															// @ts-expect-error - this is a dynamic import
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
							{isFieldHidden(
								guestListFieldInfos,
								fields.linkedinProfileUrl.name,
							) ? (
								<input
									{...getInputProps(fields.linkedinProfileUrl, {
										type: 'hidden',
									})}
									disabled
								/>
							) : (
								<Field
									inputProps={{
										...getInputProps(fields.linkedinProfileUrl, {type: 'text'}),
										placeholder: 'Enter the LinkedIn profile URL',
									}}
									labelProps={{
										htmlFor: fields.linkedinProfileUrl.id,
										children: 'LinkedIn Profile URL',
									}}
									errors={fields.linkedinProfileUrl.errors}
								/>
							)}
							<ContactCompanyFieldset
								config={fields.company}
								enrichmentResult={enrichmentResult}
							/>
							{isFieldHidden(guestListFieldInfos, fields.company.name) ? (
								<input
									{...getInputProps(fields.company, {type: 'hidden'})}
									disabled
								/>
							) : (
								<Field
									inputProps={{
										...getInputProps(fields.companyPosition, {type: 'text'}),
										placeholder: 'Enter the company role',
									}}
									labelProps={{
										htmlFor: fields.companyPosition.id,
										children: 'Company Role',
									}}
									errors={fields.companyPosition.errors}
								/>
							)}
							{minimal ? null : (
								<>
									<div
										className={cn(
											'grid gap-x-10',
											isFieldHidden(
												guestListFieldInfos,
												fields.birthdate.name,
											) ||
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
										<TextAreaField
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
									isFieldHidden(
										guestListFieldInfos,
										fields.rating.name,
									) ? null : (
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
					</>
				</ScrollArea>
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
													showAllLeads,
													detailsTab,
												})}`
										: isGuest
											? `/events/${eventId}/guests${serializeGuests({
													q: query,
													tab,
													showAllLeads,
													detailsTab,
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
