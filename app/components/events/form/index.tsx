import {ConnectStripeAccountForm} from '@/components/billing/connect-stripe-account-form'
import {
	ComboboxField,
	EmbeddedField,
	ErrorList,
	Field,
	Form,
	TipTapEditorField,
	type ComboboxRecord,
} from '@/components/forms.tsx'
import PenIcon from '@/components/icons/pen-icon'
import XMarkIcon from '@/components/icons/x-mark-icon'
import {InputErrorWrapper} from '@/components/input_error_wrapper'
import {Button, buttonVariants} from '@/components/ui/button.tsx'
import {Label} from '@/components/ui/label'
import {Switch} from '@/components/ui/switch'
import {Tooltip, TooltipContent, TooltipTrigger} from '@/components/ui/tooltip'
import {useIsPending} from '@/hooks/use-is-pending'
import {deleteCloudflareImageTask} from '@/tasks/delete_cloudflare_image_task'
import {requireUser} from '@/utils/auth/auth.server'
import {validateCSRF} from '@/utils/cookies/csrf.server.ts'
import {
	getFieldsetProps,
	getFormProps,
	getInputProps,
	getTextareaProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {TZDate} from '@date-fns/tz'
import {InformationCircleIcon} from '@hugeicons/react'
import {parseFormData} from '@mjackson/form-data-parser'
import {
	EventType,
	Prisma,
	type Address,
	type Client,
	type Event,
	type EventImage,
	type EventImageVariant,
} from '@prisma/client'
import {currencies} from 'currencies.json'
import currency from 'currency.js'
import {format, isAfter} from 'date-fns'
import {fromZonedTime, toZonedTime} from 'date-fns-tz'
import DomPurify from 'isomorphic-dompurify'
import moment from 'moment-timezone'
import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {data, Link, useActionData, useNavigate} from 'react-router'
import {useSpinDelay} from 'spin-delay'
import {serverOnly$} from 'vite-env-only/macros'
import {z} from 'zod'

import {LocationPreview} from '@/components/events/form/location-preview'
import {type Route} from '@/routes/events+/new'
import {
	createToastHeaders,
	redirectWithToast,
} from '@/utils/cookies/toast.server.ts'
import {prisma} from '@/utils/data/db.server'
import {initializeDate} from '@/utils/date-time/timepicker'
import {getEventPlaceholderImageUrl} from '@/utils/events/events.client'
import {
	createMiniGuestForm,
	createRegistrationForm,
} from '@/utils/events/events.server'
import {EventFormSchema, SubmitSchema} from '@/utils/events/schemas'
import {MAX_FILE_SIZE, sanitizeFilename} from '@/utils/media/media'
import {createMemoryUploadHandler} from '@/utils/media/upload.server'
import {getSymbolNative} from '@/utils/misc/currencies'
import {cn} from '@/utils/misc/misc'
import {uploadToCloudflare} from '@/utils/providers/cloudflare.server'
import {NewEventDataStorage} from '@/utils/storage/new-event-data'
import {checkHoneypot} from '@/utils/web-http/honeypot.server'
import {parseStringifiedFormData, stringifyFormData} from '@/utils/web-http/web'
import {useBreakpoint} from '~/app/hooks/use-breakpoint'
import AddImageIcon from '../../icons/add-image-icon'
import LightBulbIcon from '../../icons/light-bulb-icon'
import ShuffleIcon from '../../icons/shuffle-icon'
import {
	HybridTooltip,
	HybridTooltipContent,
	HybridTooltipTrigger,
} from '../../ui/hybrid-tooltip'
import {ScrollArea} from '../../ui/scroll-area'
import {EventAddressSelect} from './address-select'
import EventDateSelect from './date-select'
export const DATE_FORMAT = "yyyy-MM-dd'T'HH:mm"
const DEFAULT_DESCRIPTION =
	'<p>Something’s brewing—and you’re on the list. We’re still putting the final touches on the plan, but expect a cozy, curious, and creative space to mingle, learn, and have a little fun along the way. Come solo or bring a friend. Either way, you’re in good company.</p>'

export const ImageFieldsetSchema = z.object({
	id: z.string().optional(),
	file: z
		.instanceof(File)
		.optional()
		.refine(file => {
			return !file || file.size <= MAX_FILE_SIZE
		}, 'File size must be less than 5MB'),
})

export const action = serverOnly$(async function ({
	request,
	params,
}: Route.ActionArgs) {
	const {client, user} = await requireUser(request)
	const eventId = params.id

	const formData = await parseFormData(
		request,
		createMemoryUploadHandler({
			maxPartSize: MAX_FILE_SIZE,
		}),
	)

	await validateCSRF(formData, request.headers)
	checkHoneypot(formData)

	const event = await prisma.event.findUnique({
		where: {id: eventId || '__new_event__'},
		select: {address: {select: {id: true}}},
	})
	const existingAddressPresent = !!event?.address?.id

	const submission = await parseWithZod(formData, {
		schema: EventFormSchema.transform(async (data, ctx) => {
			// TODO: Uncomment this when we have a way to check if the client has a Stripe account
			// const allowedToCreateEvent = await canCreateEvent(client)
			// if (!allowedToCreateEvent) {
			// 	ctx.addIssue({
			// 		path: ['title'],
			// 		code: z.ZodIssueCode.custom,
			// 		message:
			// 			'You exceeded your usage limit for creating events. Please upgrade your plan',
			// 	})
			// 	return z.NEVER
			// }
			const ticketPrice =
				data.ticketCurrency && data.ticketPrice
					? currency(data.ticketPrice, {
							symbol: data.ticketCurrency,
						})
					: null
			const timezones = moment.tz.names()
			const capacity = data.capacity || null
			if (!timezones.includes(data.timezone)) {
				ctx.addIssue({
					path: ['timezone'],
					code: z.ZodIssueCode.custom,
					message: 'Invalid timezone',
				})
			}
			if (!eventId && isAfter(new Date(), data.startDate)) {
				ctx.addIssue({
					path: ['startDate'],
					code: z.ZodIssueCode.custom,
					message: 'Start date must be in the future',
				})
			}

			if (!eventId && isAfter(new Date(), data.endDate)) {
				ctx.addIssue({
					path: ['endDate'],
					code: z.ZodIssueCode.custom,
					message: 'End date must be in the future',
				})
			}
			const startDateTz = new TZDate(data.startDate, data.timezone)
			const endDateTz = new TZDate(data.endDate, data.timezone)
			const startDateUtc = new Date(startDateTz.toUTCString())
			const endDateUtc = new Date(endDateTz.toUTCString())

			const {
				waitlistEnabled,
				ticketPrice: _ticketPrice,
				ticketCurrency,
				...rest
			} = data

			return {
				...rest,
				id: eventId || '__new_event__',
				placeholderImageNumber:
					data.placeholderImageNumber !== undefined
						? data.placeholderImageNumber
						: null,
				title: data.title.trim(),
				startDate: startDateUtc,
				endDate: endDateUtc,
				clientId: client.id,
				draft: data.submit === SubmitSchema.Values.draft,
				waitlistEnabledAt: waitlistEnabled ? new Date() : null,
				capacity,
				ticketPriceCents: ticketPrice?.intValue,
				ticketCurrency: ticketPrice?.intValue ? ticketCurrency : null,
				description: data.description
					? DomPurify.sanitize(data.description, {
							ADD_ATTR: ['target'],
						})
					: undefined,
				address: data.address?.street ? data.address : null,
				userId: user.id,
				existingImageId: data.image.id,
				imageFile: data.image.file,
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data({
			status: 'error',
			result: submission.reply(),
		} as const)
	}

	const {
		id,
		submit: _submit,
		address,
		existingImageId,
		imageFile,
		userId,
		clientId,
		removeImage,
		...eventData
	} = submission.value

	const createMode = id == '__new_event__'

	let cloudflareImageData
	if (imageFile && imageFile.size > 0) {
		try {
			const formData = new FormData()
			formData.append('file', imageFile)
			const result = await uploadToCloudflare(formData)
			if (!result.success) {
				throw new Error('Failed to upload image')
			}
			if (!result.data.success && result.data.errors) {
				throw new Error(
					`Failed to upload image: ${result.data.errors[0]!.message}`,
				)
			}
			cloudflareImageData = result.data.result
		} catch (error) {
			return data({
				status: 'error',
				result: submission.reply(),
			})
		}
	}

	if ((cloudflareImageData || removeImage) && existingImageId) {
		try {
			const imageToDelete = await prisma.eventImage.findUnique({
				where: {id: existingImageId},
				select: {cloudflareId: true},
			})
			await deleteCloudflareImageTask.trigger({
				cloudflareImageId: imageToDelete?.cloudflareId,
			})
		} catch (error) {
			return data({
				status: 'error',
				result: submission.reply(),
			})
		}
	}
	const image = cloudflareImageData
		? {
				...cloudflareImageData,
				cloudflareId: cloudflareImageData.id,
				uploadedAt: cloudflareImageData?.uploaded
					? new Date(cloudflareImageData?.uploaded)
					: new Date(),
				variants:
					cloudflareImageData?.variants.map(variant => ({
						url: variant,
					})) ?? [],
			}
		: undefined

	const imageData = image
		? {
				filename: image.filename,
				cloudflareId: image.cloudflareId,
				uploadedAt: image.uploadedAt,
				requiredSignedURLs: image.requireSignedURLs ?? false,
				variants: {
					create: image.variants,
				},
			}
		: undefined

	try {
		const event = await prisma.$transaction(async tx => {
			const latestEvent = await tx.event.upsert({
				where: {id, clientId: client.id},
				create: {
					...eventData,
					clientId,
					userId,
					image: {
						create: imageData,
					},
					address: address
						? {
								create: address,
							}
						: undefined,
				},
				update: {
					...eventData,
					image: {
						...(existingImageId && (imageData || removeImage)
							? {delete: {id: existingImageId}}
							: {}),
						create: imageData,
					},
					address: address
						? existingAddressPresent
							? {
									update: address,
								}
							: {
									create: address,
								}
						: existingAddressPresent
							? {delete: true}
							: undefined,
				},
				select: {
					id: true,
					title: true,
					startDate: true,
					timezone: true,
					draft: true,
					form: {select: {id: true}},
				},
			})

			if (latestEvent && !latestEvent.form) {
				await createRegistrationForm(tx, latestEvent.id)
				if (createMode) {
					await createMiniGuestForm(tx, latestEvent.id)
				}
			}

			return latestEvent
		})

		const startDate = format(
			toZonedTime(event.startDate, event.timezone),
			"EEEE, MMMM do, yyyy 'at' h:mm a",
		)

		return await redirectWithToast(`/events/${event.id}`, {
			title: `Your event was successfully ${event.draft ? 'saved as draft' : createMode ? 'created' : 'updated'}!`,
			description: `${event.title} will happen on ${startDate}`,
		})
	} catch (error) {
		if (
			error instanceof Error ||
			error instanceof Prisma.PrismaClientKnownRequestError
		) {
			return data(
				{
					status: 'error',
					result: submission.reply({
						formErrors: [error.message],
					}),
				} as const,
				{
					status: 400,
					headers: await createToastHeaders({
						title: 'Error',
						description: error.message,
						status: 'error',
					}),
				},
			)
		} else {
			return data(
				{
					status: 'error',
					result: submission.reply({
						formErrors: ['An unknown error occurred'],
					}),
				} as const,
				{
					status: 400,
					headers: await createToastHeaders({
						title: 'Error',
						description: 'An unknown error occurred',
						status: 'error',
					}),
				},
			)
		}
	}
})

export type useInputControlType = {
	value: string | undefined
	change: React.Dispatch<React.SetStateAction<string | undefined>>
	focus: () => void
	blur: () => void
}

export function EventForm({
	event,
	localTimezone,
	timezones,
	countries,
	referrerRoute,
	clientHasStripeAccount,
	client,
	googleMapsAPIKey,
	authenticated = true,
}: {
	event?: Omit<Event, 'createdAt' | 'updatedAt' | 'clientId'> & {
		address: Pick<
			Address,
			| 'id'
			| 'street'
			| 'street2'
			| 'city'
			| 'state'
			| 'postalCode'
			| 'country'
			| 'latitude'
			| 'longitude'
			| 'placeId'
		> | null
		image:
			| (Pick<EventImage, 'id'> & {
					variants: Array<Pick<EventImageVariant, 'url'>>
			  })
			| null
	}
	localTimezone: string
	timezones: Array<ComboboxRecord>
	countries: Array<ComboboxRecord>
	referrerRoute: string
	clientHasStripeAccount: boolean
	authenticated?: boolean
	client?: Pick<Client, 'name' | 'id'> | null
	googleMapsAPIKey?: string
}) {
	const actionData = useActionData<typeof action>()
	const navigate = useNavigate()
	const breakpoint = useBreakpoint()

	const formRef = useRef<HTMLFormElement>(null)
	const submitRef = useRef<HTMLButtonElement>(null)
	const imageInputRef = useRef<HTMLInputElement>(null)
	const [newEventDataProcessed, setNewEventDataProcessed] = useState(false)
	const newEventDataStorage = useMemo(() => new NewEventDataStorage(), [])
	const newEventData = newEventDataStorage.read()
	const newEventFormData = newEventData
		? parseStringifiedFormData(newEventData)
		: null

	const [paidTicketsEnabled, setPaidTicketsEnabled] = useState(
		Boolean(event?.ticketPriceCents),
	)

	const initialTimezone =
		event?.timezone ||
		(newEventFormData?.get('timezone') as string) ||
		localTimezone
	const defaultStartDate = initializeDate(
		event?.startDate ||
			(newEventFormData?.get('startDate')
				? new Date(newEventFormData?.get('startDate') as string)
				: undefined),
		initialTimezone,
		!event,
	)
	const defaultEndDate = initializeDate(
		event?.endDate ||
			(newEventFormData?.get('endDate')
				? new Date(newEventFormData?.get('endDate') as string)
				: defaultStartDate
					? new Date(defaultStartDate.getTime() + 60 * 60 * 1000)
					: undefined),
		initialTimezone,
		!event,
	)

	const [form, fields] = useForm({
		id: event?.id ? `edit-event-${event.id}` : 'new-event',
		constraint: getZodConstraint(EventFormSchema),
		lastResult: actionData?.result,
		defaultValue: {
			...(event ? event : {}),
			title: event?.title || (newEventFormData?.get('title') as string) || '',
			type:
				event?.type ||
				(newEventFormData?.get('type') as string) ||
				EventType.OWNED,
			capacity:
				event?.capacity ||
				(newEventFormData?.get('capacity') as string) ||
				null,
			externalLandingPageUrl:
				event?.externalLandingPageUrl ||
				(newEventFormData?.get('externalLandingPageUrl') as string) ||
				null,
			startDate: defaultStartDate
				? fromZonedTime(defaultStartDate, initialTimezone).toISOString()
				: null,
			endDate: defaultEndDate
				? fromZonedTime(defaultEndDate, initialTimezone).toISOString()
				: null,
			timezone: initialTimezone,
			placeholderImageNumber: event
				? event.placeholderImageNumber
				: newEventFormData?.get('placeholderImageNumber')
					? parseInt(newEventFormData?.get('placeholderImageNumber') as string)
					: getRandomPlaceholderImageNumber(),
			description:
				event?.description ??
				(newEventFormData?.get('description') as string) ??
				'',
			image: event?.image,
			address:
				event?.address ||
				(newEventFormData
					? {
							street: newEventFormData?.get('address.street') as string,
							street2: newEventFormData?.get('address.street2') as string,
							city: newEventFormData?.get('address.city') as string,
							state: newEventFormData?.get('address.state') as string,
							postalCode: newEventFormData?.get('address.postalCode') as string,
							country: newEventFormData?.get('address.country') as string,
							latitude: newEventFormData?.get('address.latitude') as string,
							longitude: newEventFormData?.get('address.longitude') as string,
							placeId: newEventFormData?.get('address.placeId') as string,
						}
					: undefined),
			waitlistEnabled:
				(newEventFormData?.get('waitlistEnabled') as string) ||
				(!!event?.waitlistEnabledAt).toString(),
			ticketPrice:
				event?.ticketPriceCents && event?.ticketCurrency
					? currency(event.ticketPriceCents, {
							fromCents: true,
							symbol: event.ticketCurrency,
						}).value
					: undefined,
			ticketCurrency:
				event?.ticketCurrency ??
				(newEventFormData?.get('ticketCurrency') as string) ??
				'EUR',
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: EventFormSchema})
		},
	})

	const type = useInputControl(fields.type)
	const waitlistEnabled = useInputControl(fields.waitlistEnabled)
	const description = useInputControl(fields.description)
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const currencyValue = useInputControl(fields.ticketCurrency)
	const imageField = fields.image.getFieldset()
	const existingImage = Boolean(imageField.id.initialValue)
	const placeholderImageNumber = useInputControl(fields.placeholderImageNumber)
	const [placeholderImageUrl, setPlaceholderImageUrl] = useState<string | null>(
		null,
	)

	useEffect(() => {
		setPlaceholderImageUrl(
			placeholderImageNumber.value
				? getEventPlaceholderImageUrl(parseInt(placeholderImageNumber.value))
				: null,
		)
	}, [placeholderImageNumber.value])

	const [previewImage, setPreviewImage] = useState<string | null>(
		event?.image?.variants?.[0]?.url || null,
	)

	function getRandomPlaceholderImageNumber(existing?: string): string {
		const choices = Array.from({length: 10}, (_, i) => `${i + 1}`)
		if (existing !== undefined) {
			const filtered = choices.filter(n => n !== existing)
			return filtered[Math.floor(Math.random() * filtered.length)] as string
		}
		return choices[Math.floor(Math.random() * 10)] as string
	}

	const addressFieldset = fields.address.getFieldset()

	const removeImageControl = useInputControl(fields.removeImage)

	const addressControl = {
		street: useInputControl(addressFieldset.street),
		street2: useInputControl(addressFieldset.street2),
		city: useInputControl(addressFieldset.city),
		state: useInputControl(addressFieldset.state),
		postalCode: useInputControl(addressFieldset.postalCode),
		country: useInputControl(addressFieldset.country),
		latitude: useInputControl(addressFieldset.latitude),
		longitude: useInputControl(addressFieldset.longitude),
		placeId: useInputControl(addressFieldset.placeId),
	}

	const addressErrors = {
		street: addressFieldset.street.errors,
		street2: addressFieldset.street2.errors,
		city: addressFieldset.city.errors,
		state: addressFieldset.state.errors,
		postalCode: addressFieldset.postalCode.errors,
		country: addressFieldset.country.errors,
		latitude: addressFieldset.latitude.errors,
		longitude: addressFieldset.longitude.errors,
		placeId: addressFieldset.placeId.errors,
	}

	const dateState = {
		startDate: useInputControl(fields.startDate),
		endDate: useInputControl(fields.endDate),
		timezone: useInputControl(fields.timezone),
	}

	const dateErrors = {
		startDate: fields.startDate.errors,
		endDate: fields.endDate.errors,
		timezone: fields.timezone.errors,
	}

	async function saveFormDataAndRedirect() {
		if (!formRef.current) return

		const formData = new FormData(formRef.current)
		const formDataStringified = await stringifyFormData(formData)
		newEventDataStorage.write(formDataStringified)
		navigate(`/signup`)
	}

	function updateImageInputFromNewEventData(
		blob: (Blob & {name: string}) | undefined,
	) {
		if (!imageInputRef.current || !blob || !blob.name) return

		const file = new File([blob], blob.name, {
			type: blob.type || 'image/jpeg',
			lastModified: Date.now(),
		})

		const dataTransfer = new DataTransfer()
		dataTransfer.items.add(file)
		imageInputRef.current.files = dataTransfer.files

		const changeEvent = new Event('change', {bubbles: true})
		imageInputRef.current.dispatchEvent(changeEvent)
	}

	const handleNewEventData = useCallback(
		function () {
			if (!newEventDataProcessed && newEventFormData && submitRef.current) {
				setNewEventDataProcessed(true)

				updateImageInputFromNewEventData(
					newEventFormData?.get('image.file') as
						| (Blob & {name: string})
						| undefined,
				)
				newEventDataStorage.clear()
				submitRef.current.click()
			}
		},
		[newEventDataProcessed, newEventDataStorage, newEventFormData],
	)

	useEffect(() => {
		handleNewEventData()
	}, [handleNewEventData])

	return (
		<>
			<Form
				{...getFormProps(form)}
				ref={formRef}
				method="POST"
				encType="multipart/form-data"
				className="flex flex-col lg:border lg:rounded-xl lg:overflow-hidden pb-20 lg:pb-0 h-full max-w-screen-xl mx-auto"
			>
				<div className="fixed bottom-0 left-0 lg:relative w-full flex flex-row-reverse justify-start items-center gap-x-3 border-t lg:border-t-0 lg:border-b p-4 bg-accent z-20">
					<Button
						ref={submitRef}
						type="submit"
						size="lg"
						value="submit"
						name="submit"
						disabled={isPending}
						loading={isLoading}
						className="rounded-xl"
						onClick={e => {
							if (!authenticated) {
								e.preventDefault()
								saveFormDataAndRedirect()
							}
						}}
					>
						{event ? 'Save' : 'Create Event'}
					</Button>
					{authenticated ? (
						<Link
							to={referrerRoute}
							className={cn(
								buttonVariants({variant: 'link'}),
								'flex items-center gap-x-3 pr-0 text-gray-500 hover:text-gray-700',
							)}
						>
							Cancel <XMarkIcon className="size-4" />
						</Link>
					) : null}
				</div>
				<ScrollArea className="h-0 flex-grow" fadeStyle="opacity">
					<div className="w-full p-4">
						<button
							type="submit"
							className="sr-only"
							value="submit"
							name="submit"
						>
							submit
						</button>
						<input
							{...getInputProps(fields.removeImage, {
								type: 'hidden',
							})}
							value={removeImageControl.value}
						/>
						<input
							type="hidden"
							name={fields.placeholderImageNumber.name}
							value={placeholderImageNumber.value || ''}
						/>
						<input
							{...getInputProps(fields.description, {
								type: 'hidden',
								defaultValue: description.value,
							})}
						/>
						<input
							{...getInputProps(fields.type, {
								type: 'hidden',
								defaultValue: type.value,
							})}
						/>
						<input
							{...getInputProps(fields.startDate, {type: 'hidden'})}
							value={dateState.startDate.value}
						/>
						<input
							{...getInputProps(fields.endDate, {type: 'hidden'})}
							value={dateState.endDate.value}
						/>
						<input
							{...getInputProps(fields.timezone, {type: 'hidden'})}
							value={dateState.timezone.value}
						/>
						<input
							{...getInputProps(addressFieldset.street, {type: 'hidden'})}
							value={addressControl.street.value}
						/>
						<input
							{...getInputProps(addressFieldset.street2, {type: 'hidden'})}
							value={addressControl.street2.value}
						/>

						<input
							{...getInputProps(addressFieldset.city, {type: 'hidden'})}
							value={addressControl.city.value}
						/>
						<input
							{...getInputProps(addressFieldset.state, {type: 'hidden'})}
							value={addressControl.state.value}
						/>
						<input
							{...getInputProps(addressFieldset.postalCode, {type: 'hidden'})}
							value={addressControl.postalCode.value}
						/>
						<input
							{...getInputProps(addressFieldset.country, {type: 'hidden'})}
							value={addressControl.country.value}
						/>
						<input
							{...getInputProps(addressFieldset.placeId, {type: 'hidden'})}
							value={addressControl.placeId.value}
						/>
						<input
							{...getInputProps(addressFieldset.latitude, {type: 'hidden'})}
							value={addressControl.latitude.value}
						/>
						<input
							{...getInputProps(addressFieldset.longitude, {type: 'hidden'})}
							value={addressControl.longitude.value}
						/>
						<div className="grid grid-cols-1 lg:grid-cols-5 xl:grid-cols-2 gap-x-10">
							<div className="lg:col-span-3 xl:col-span-1">
								<div className="mb-2">
									<EmbeddedField
										inputProps={{
											...getInputProps(fields.title, {type: 'text'}),
											placeholder: 'Event name',
											autoFocus: true,
										}}
										inputClassName="font-unbounded text-3xl"
										errors={fields.title.errors}
										inputWrapperClassName="my-0"
									/>
									<h2 className="text-base my-0">
										Hosted by {client?.name ?? '[your company name]'}
									</h2>
								</div>

								<div className="flex flex-col gap-2">
									<EventDateSelect
										dateState={dateState}
										dateErrors={dateErrors}
										localTimezone={localTimezone}
										initialTimezone={initialTimezone}
										timezones={timezones}
									/>

									<EventAddressSelect
										event={event}
										addressControl={addressControl}
										addressErrors={addressErrors}
										countries={countries}
									/>
								</div>

								<InputErrorWrapper />

								<Label
									htmlFor={fields.description.id}
									className="flex items-center justify-between text-lg font-heading normal-case font-semibold"
								>
									About the event
								</Label>
								<div className="w-full relative">
									<TipTapEditorField
										textareaProps={{
											...getTextareaProps(fields.description),
											value: description.value,
											onChange: e => description.change(e.target.value),
											placeholder: 'Add details about your event here...',
										}}
										labelProps={{}}
										prefill={DEFAULT_DESCRIPTION}
										errors={fields.description.errors}
										field={description}
									/>
									<HybridTooltip>
										<HybridTooltipTrigger asChild>
											<Button
												type="button"
												variant="default"
												size={breakpoint.md ? 'sm' : 'icon'}
												className="absolute bottom-1 left-1 hover:text-primary focus:text-primary"
											>
												<span className="max-md:sr-only">
													Guide me with Tips
												</span>
												<LightBulbIcon className="size-6 md:size-4 text-inherit" />
											</Button>
										</HybridTooltipTrigger>
										<HybridTooltipContent>
											<div className="flex flex-col gap-y-2">
												<span className="text-xs italic">
													Need help getting started? Here’s what you might want
													to include
												</span>

												<div>
													<strong className="text-primary">
														What the event is about
													</strong>
													<div>
														A quick intro to set the context. Who’s it for?
														What’s the purpose?
													</div>
												</div>

												<div>
													<strong className="text-primary">Why attend</strong>
													<div>
														Any highlights worth mentioning – a product reveal?
														A great speaker? A great chef? Intimate setting?
														Curated crowd?
													</div>
												</div>

												<div>
													<strong className="text-primary">
														What to expect{' '}
													</strong>
													<div>
														{' '}
														Give people a sense of the flow or format (casual?
														structured? interactive?)
													</div>
												</div>

												<div>
													<strong className="text-primary">Key details</strong>
													<div>RSVP deadline</div>
												</div>

												<div>
													<strong className="text-primary">
														Optional extras
													</strong>
													<div>
														Agenda, dress code, partners, anything you think
														matters
													</div>
												</div>
											</div>
										</HybridTooltipContent>
									</HybridTooltip>
									{!description.value || description.value === '<p></p>' ? (
										<Button
											type="button"
											variant="link"
											size="sm"
											className="absolute bottom-1 right-1 outline-none ring-0 !text-xs bg-accent border"
											onClick={() => {
												description.change(DEFAULT_DESCRIPTION)
											}}
										>
											Prefill with template
										</Button>
									) : description.value ? (
										<Button
											type="button"
											variant="link"
											size="sm"
											className="absolute bottom-1 right-1 outline-none ring-0 !text-xs bg-accent border"
											onClick={() => {
												description.change('')
											}}
										>
											Clear
										</Button>
									) : null}
								</div>
								<div className="hidden lg:block">
									<Label className="flex items-center justify-between text-lg font-heading normal-case font-semibold text-accent-foreground">
										Location
									</Label>
									<LocationPreview
										addressControl={addressControl}
										googleMapsAPIKey={googleMapsAPIKey}
									/>
								</div>
								{form.errors?.length ? (
									<ErrorList errors={form.errors} />
								) : null}
							</div>
							<div className="lg:col-span-2 xl:col-span-1 mt-4 lg:mt-0">
								<fieldset {...getFieldsetProps(fields.image)}>
									<div className="flex flex-col h-full">
										<div className="w-full h-full">
											<div className="relative w-full h-full sm:mx-auto">
												<label
													htmlFor={fields.image.id}
													className={cn(
														'group absolute w-full md:mx-auto rounded-lg focus-within:!ring-primary',
														{
															'bg-secondary-100 hover:bg-secondary-200 opacity-80 focus-within:opacity-100 hover:opacity-100':
																!previewImage,
															'focus-within:ring-4': !existingImage,
														},
													)}
												>
													<span className="sr-only">Image</span>
												</label>
												{existingImage ? (
													<input
														{...getInputProps(imageField.id, {type: 'hidden'})}
													/>
												) : null}
												<input
													{...getInputProps(imageField.file, {type: 'file'})}
													ref={imageInputRef}
													accept=".png,.gif,.jpeg,.jpg,.webp,.svg"
													aria-label="Image"
													className="sr-only"
													onChange={event => {
														const file = event.target.files?.[0]

														if (file) {
															const sanitizedFilename = sanitizeFilename(
																file.name,
															)
															const sanitizedFile = new File(
																[file],
																sanitizedFilename,
																{
																	type: file.type,
																	lastModified: file.lastModified,
																},
															)

															const dataTransfer = new DataTransfer()
															dataTransfer.items.add(sanitizedFile)
															event.target.files = dataTransfer.files

															const reader = new FileReader()
															reader.onloadend = () => {
																setPreviewImage(reader.result as string)
															}
															reader.readAsDataURL(sanitizedFile)
														} else {
															setPreviewImage(null)
														}
													}}
												/>
												<div className="w-full h-fit bg-muted/25 p-4 rounded-xl">
													<div className="relative mx-auto w-auto h-auto aspect-[2/3] max-h-[600px] focus:ring-primary bg-accent">
														{previewImage || placeholderImageUrl ? (
															<div className="relative w-full h-full focus:ring-primary">
																{!existingImage && previewImage ? (
																	<div className="pointer-events-none absolute -left-1 top-0 -translate-y-1/3 -rotate-12 rounded-sm bg-secondary-100 px-2 py-1 text-sm text-secondary-foreground shadow-md">
																		new
																	</div>
																) : null}

																<img
																	src={previewImage || placeholderImageUrl!}
																	alt={event?.title ?? 'Event Image'}
																	loading="lazy"
																	className="size-full object-contain md:mx-auto rounded-lg object-center border"
																/>

																<div className="absolute top-0 -right-3 -translate-y-1/3 z-10 flex items-center gap-x-2">
																	{existingImage || previewImage ? (
																		<>
																			<Button
																				type="button"
																				variant="default"
																				size="icon"
																				onClick={() =>
																					imageInputRef.current?.click()
																				}
																			>
																				<PenIcon className="size-4" />
																			</Button>
																			<Button
																				type="button"
																				variant="default"
																				size="icon"
																				onClick={() => {
																					removeImageControl.change('true')
																					placeholderImageNumber.change(
																						undefined,
																					)
																					if (imageInputRef.current) {
																						imageInputRef.current.value = ''
																						const changeEvent = new Event(
																							'change',
																							{bubbles: true},
																						)
																						imageInputRef.current.dispatchEvent(
																							changeEvent,
																						)
																					}
																				}}
																			>
																				<XMarkIcon className="size-4" />
																			</Button>
																		</>
																	) : (
																		<>
																			<Tooltip>
																				<TooltipTrigger asChild>
																					<Button
																						type="button"
																						size="icon"
																						variant="default"
																						onClick={() =>
																							placeholderImageNumber.change(
																								getRandomPlaceholderImageNumber(
																									placeholderImageNumber.value,
																								),
																							)
																						}
																					>
																						<ShuffleIcon className="size-5" />
																					</Button>
																				</TooltipTrigger>
																				<TooltipContent>
																					Random placeholder image
																				</TooltipContent>
																			</Tooltip>
																			<Tooltip>
																				<TooltipTrigger asChild>
																					<Button
																						type="button"
																						size="icon"
																						variant="default"
																						onClick={() =>
																							placeholderImageNumber.change(
																								undefined,
																							)
																						}
																					>
																						<XMarkIcon className="size-6" />
																					</Button>
																				</TooltipTrigger>
																				<TooltipContent>
																					Remove placeholder image
																				</TooltipContent>
																			</Tooltip>
																		</>
																	)}
																</div>

																{!previewImage && placeholderImageUrl ? (
																	<>
																		<button
																			type="button"
																			className="absolute top-0 left-0 w-full h-full opacity-0"
																			onClick={() =>
																				imageInputRef.current?.click()
																			}
																		>
																			<span className="sr-only">
																				Upload image
																			</span>
																		</button>
																		<Button
																			type="button"
																			variant="default"
																			size="lg"
																			className={cn(
																				'absolute left-1/2 bottom-10 -translate-x-1/2 text-xs bg-accent max-w-[90%] shadow',
																				fields.image.errors?.length
																					? 'border-destructive-600'
																					: 'border-foreground-muted',
																			)}
																			onClick={() =>
																				imageInputRef.current?.click()
																			}
																		>
																			<AddImageIcon className="size-6" />
																			Click anywhere to upload your own image
																		</Button>
																	</>
																) : null}
															</div>
														) : (
															<>
																<div className="absolute top-0 -right-3 -translate-y-1/2 z-10 flex items-center gap-x-2">
																	<Tooltip>
																		<TooltipTrigger asChild>
																			<Button
																				type="button"
																				size="icon"
																				variant="default"
																				onClick={() =>
																					placeholderImageNumber.change(
																						getRandomPlaceholderImageNumber(
																							placeholderImageNumber.value,
																						),
																					)
																				}
																			>
																				<ShuffleIcon className="size-5" />
																			</Button>
																		</TooltipTrigger>
																		<TooltipContent>
																			Random placeholder image
																		</TooltipContent>
																	</Tooltip>
																</div>
																<button
																	type="button"
																	className={cn(
																		'flex flex-col gap-10 h-full w-full md:w-full md:mx-auto items-center justify-center rounded-lg border text-4xl text-muted-foreground',
																		fields.image.errors?.length
																			? 'border-destructive-600'
																			: 'border-foreground-muted',
																	)}
																	onClick={() => imageInputRef.current?.click()}
																>
																	<AddImageIcon className="size-1/4 saturate-0" />
																	<span className="flex flex-col items-center font-heading uppercase text-lg">
																		Click anywhere to upload your image
																	</span>
																</button>
															</>
														)}
													</div>
												</div>
											</div>
											<InputErrorWrapper>
												<ErrorList
													id={imageField.file.errorId}
													errors={imageField.file.errors}
												/>
											</InputErrorWrapper>
										</div>
									</div>
								</fieldset>

								<div className="flex flex-col">
									<Label
										htmlFor={fields.description.id}
										className="flex items-center justify-between text-lg font-heading normal-case font-semibold"
									>
										Event Settings
									</Label>
									<div className="p-4 bg-accent rounded-lg mt-4 border">
										<div
											className={cn('flex flex-col', {
												'opacity-50': type.value === EventType.THIRD_PARTY,
											})}
										>
											<div className="flex items-center justify-between">
												<Label className="flex items-center gap-1">
													Want to add a waitlist?{' '}
													<Tooltip>
														<TooltipTrigger>
															<InformationCircleIcon className="size-4" />
														</TooltipTrigger>
														<TooltipContent type="warning">
															Third party events do not support waitlists
														</TooltipContent>
													</Tooltip>
												</Label>
												<Switch
													checked={waitlistEnabled.value === 'true'}
													onCheckedChange={value =>
														waitlistEnabled.change(value.toString())
													}
													className="!opacity-100"
													disabled={type.value === EventType.THIRD_PARTY}
												/>
											</div>
											<span className="text-xs text-muted-foreground font-body !normal-case">
												Add a waitlist to your event.
											</span>
										</div>

										<input
											{...getInputProps(fields.waitlistEnabled, {
												type: 'hidden',
											})}
											defaultValue={waitlistEnabled.value}
										/>
										<InputErrorWrapper>
											<ErrorList
												id={fields.waitlistEnabled.errorId}
												errors={fields.waitlistEnabled.errors}
											/>
										</InputErrorWrapper>

										<div className="flex flex-col">
											<div className="flex items-center justify-between">
												<Label className="flex items-center gap-1">
													Tickets
													<Tooltip>
														<TooltipTrigger>
															<InformationCircleIcon className="size-4" />
														</TooltipTrigger>
														<TooltipContent type="warning">
															Is this a free or paid event?
														</TooltipContent>
													</Tooltip>
												</Label>
												<Switch
													checked={paidTicketsEnabled}
													onCheckedChange={setPaidTicketsEnabled}
													className="!opacity-100"
												/>
											</div>
											<span className="text-xs text-muted-foreground font-body !normal-case">
												Add tickets to your event.
											</span>
										</div>

										{paidTicketsEnabled ? (
											<>
												<div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-10 mb-3">
													<Field
														inputProps={{
															...getInputProps(fields.ticketPrice, {
																type: 'number',
																placeholder: 'Ticket price',
															}),
														}}
														labelProps={{
															htmlFor: fields.ticketPrice.id,
															children: 'Ticket price',
														}}
														prefix={
															<span className="text-muted-foreground">
																{getSymbolNative(currencyValue.value ?? 'EUR')}
															</span>
														}
														errorWrapperClassName="!min-h-0 !p-0"
													/>
													<div className="flex items-center gap-x-1 mt-2 md:mt-0">
														<ComboboxField
															records={currencies.map(curr => ({
																id: curr.code,
																name: `${curr.name} - ${curr.code}`,
																value: curr.code,
															}))}
															inputProps={{
																...getInputProps(fields.ticketCurrency, {
																	type: 'text',
																}),
															}}
															labelProps={{
																htmlFor: fields.ticketCurrency.id,
																children: 'Currency',
															}}
															errors={fields.ticketCurrency.errors}
															errorsClassNameWrapper="!min-h-0 !p-0"
															comboBoxProps={{
																onChange(value) {
																	currencyValue.change(value?.value)
																},
															}}
															className="!mb-0 w-full"
														/>
														<InputErrorWrapper>
															<ErrorList errors={fields.ticketPrice.errors} />
														</InputErrorWrapper>
													</div>
												</div>
											</>
										) : (
											<>
												<input
													{...getInputProps(fields.ticketPrice, {
														type: 'hidden',
													})}
												/>
												<input
													{...getInputProps(fields.ticketCurrency, {
														type: 'hidden',
													})}
												/>
											</>
										)}

										<Field
											className="mt-4"
											inputWrapperClassName="mt-0"
											inputProps={{
												...getInputProps(fields.capacity, {type: 'number'}),
												placeholder:
													'Is there a limit to the number of guests?',
											}}
											labelProps={{
												htmlFor: fields.capacity.id,
												children: 'Capacity',
											}}
											errors={fields.capacity.errors}
										/>
									</div>
								</div>
								<div className="lg:hidden">
									<Label className="flex items-center justify-between text-lg font-heading normal-case font-semibold text-accent-foreground">
										Location
									</Label>
									<LocationPreview
										addressControl={addressControl}
										googleMapsAPIKey={googleMapsAPIKey}
									/>
								</div>
							</div>
						</div>
					</div>
				</ScrollArea>
			</Form>
			<ConnectStripeAccountForm
				paidTicketsEnabled={paidTicketsEnabled}
				setPaidTicketsEnabled={setPaidTicketsEnabled}
				clientHasStripeAccount={clientHasStripeAccount}
			/>
		</>
	)
}
