import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {
	Alert01Icon,
	Calendar03Icon,
	Cancel01Icon,
	CancelCircleIcon,
	CheckmarkCircle02Icon,
	Settings02Icon,
	Tick02Icon,
	UserQuestion02Icon,
} from '@hugeicons/react'
import {Channel, CustomerIoRegion, type EventConfig, Rsvp} from '@prisma/client'
import {
	type ActionFunctionArgs,
	type LoaderFunctionArgs,
	type MetaFunction,
	redirect,
} from '@remix-run/node'
import {data, Link, useActionData, useLoaderData} from '@remix-run/react'
import {RegionEU, RegionUS, TrackClient} from 'customerio-node'
import {isAfter} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {convert} from 'html-to-text'
import * as QrCode from 'qrcode'
import {useEffect, useState} from 'react'
import {z} from 'zod'
import coverAssetUrl from '~/assets/images/cover.png?url'
import {RsvpEmail} from '~/components/emails/rsvp_email'
import {EventTimeAndLocation} from '~/components/event_time_and_location'
import {ErrorList, Field, Form} from '~/components/forms'
import {GuestAvatar} from '~/components/guest_avatar'
import {H1} from '~/components/h1'
import {LocalistaEnvelope} from '~/components/icons/localista_envelope'
import {Alert, AlertDescription, AlertTitle} from '~/components/ui/alert'
import {AspectRatio} from '~/components/ui/aspect-ratio'
import {Button, buttonVariants} from '~/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '~/components/ui/dialog'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {getUser} from '~/utils/auth.server'
import {EmailSchema} from '~/utils/auth_schemas'
import {isHighLuminance, isLowContrast} from '~/utils/colors'
import {rsvpKey, rsvpStorage} from '~/utils/cookies/rsvp.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/db.server'
import {sendEmail} from '~/utils/email.server'
import {validatePostRequest} from '~/utils/forms.server'
import {
	cn,
	combineHeaders,
	getEventPublicUrl,
	getLocaleFromRequest,
} from '~/utils/misc'
import EventConfigForm from './__event_config_form'

interface RelativeFontSizeValue {
	toTailwindCn: string
	toPX: number
}

export interface RelativeFontSizeValues {
	smaller: RelativeFontSizeValue
	normal: RelativeFontSizeValue
	larger: RelativeFontSizeValue
}

export const EVENT_PUBLIC_PATH_REGEX = /^\/events\/p\/(?<eventId>\w+)\/?$/
export type EventConfigWithoutId = Omit<EventConfig, 'id' | 'eventId'>

export const RelativeFontSizeValuesByType: Record<
	'title' | 'accent' | 'text',
	RelativeFontSizeValues
> = {
	title: {
		smaller: {
			toTailwindCn: '!text-lg',
			toPX: 18,
		},
		normal: {
			toTailwindCn: '!text-2xl',
			toPX: 24,
		},
		larger: {
			toTailwindCn: '!text-5xl',
			toPX: 48,
		},
	},
	accent: {
		smaller: {
			toTailwindCn: '!text-sm',
			toPX: 14,
		},
		normal: {
			toTailwindCn: '!text-base',
			toPX: 16,
		},
		larger: {
			toTailwindCn: '!text-2xl',
			toPX: 24,
		},
	},
	text: {
		smaller: {
			toTailwindCn: '!text-xs',
			toPX: 12,
		},
		normal: {
			toTailwindCn: '!text-base',
			toPX: 16,
		},
		larger: {
			toTailwindCn: '!text-xl',
			toPX: 20,
		},
	},
}

export const RsvpSchema = z.object({
	token: z.string().optional(),
	firstName: z.string(),
	lastName: z.string(),
	email: EmailSchema,
	intent: z.enum([Rsvp.YES, Rsvp.MAYBE, Rsvp.NO]),
	eventId: z.string(),
})

export const meta: MetaFunction<typeof loader> = ({matches, data}) => {
	const parentMeta = matches
		.flatMap(match => match.meta ?? [])
		.filter(meta => !('title' in meta))
		.filter(
			meta =>
				'name' in meta &&
				![
					'og:title',
					'og:description',
					'description',
					'og:image',
					'og:url',
				].includes(meta.name as string),
		)
	return [
		...parentMeta,
		{
			title: `${data?.event ? data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'og:title',
			property: 'og:title',
			content: `${data?.event ? data.event.title : 'Not Found'} | Localista`,
		},
		{
			name: 'description',
			property: 'description',
			content: convert(
				data?.event.description ||
					'Localista is a CDP that combines AI, intelligent automation and proprietary access to data to generate immediate business value and significant ROI improvements for our customers.',
			),
		},
		{
			name: 'og:description',
			property: 'og:description',
			content: convert(
				data?.event.description ||
					'Localista is a CDP that combines AI, intelligent automation and proprietary access to data to generate immediate business value and significant ROI improvements for our customers.',
			),
		},
		{
			name: 'og:url',
			property: 'og:url',
			content: `https://app.localista.ai/events/p/${data?.event.id}`,
		},
		{
			name: 'og:image',
			property: 'og:image',
			content: data?.event.image?.variants[0]?.url || coverAssetUrl,
		},
	]
}

export async function loader({request, params}: LoaderFunctionArgs) {
	const id = params.id
	const user = await getUser(request)
	const locale = getLocaleFromRequest(request)
	const url = new URL(request.url)
	const subdomain = url.hostname.split('.')[0]
	const token = url.searchParams.get('token')
	invariantResponse(id, 'Invalid event ID', {status: 400})

	const rsvpSession = await rsvpStorage.getSession(
		request.headers.get('cookie'),
	)
	const rsvped = rsvpSession.get(rsvpKey)
	const guest = rsvped
		? await prisma.guest.findUnique({
				where: {id: rsvped},
				select: {
					token: true,
					rsvp: true,
					contact: {select: {firstName: true, lastName: true, email: true}},
				},
			})
		: token
			? await prisma.guest.findUnique({
					where: {token},
					select: {
						token: true,
						rsvp: true,
						contact: {select: {firstName: true, lastName: true, email: true}},
					},
				})
			: null

	const event = await prisma.event.findUnique({
		where: {id, ...(user ? {} : {draft: false})},
		select: {
			id: true,
			title: true,
			startDate: true,
			endDate: true,
			timezone: true,
			description: true,
			externalLandingPageUrl: true,
			externalRsvpUrl: true,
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
				},
			},
			eventConfig: {
				select: {
					titleColor: true,
					titleFont: true,
					titleFontSize: true,
					accentColor: true,
					accentFont: true,
					accentFontSize: true,
					textColor: true,
					textFont: true,
					textFontSize: true,
					btnColor: true,
					bgColor: true,
					showAttendance: true,
				},
			},
		},
	})
	invariantResponse(event, 'Event not found', {status: 404})

	const recommendedFontNames = [
		'Poppins',
		'DM Sans',
		'Roboto',
		'Raleway',
		'Urbanist',
	]

	const recommendedFonts = await prisma.fontInfo.findMany({
		where: {family: {in: recommendedFontNames}},
	})

	if (
		process.env.NODE_ENV === 'production' &&
		subdomain !== event.client.slug
	) {
		throw redirect(
			getEventPublicUrl({
				eventId: event.id,
				clientSlug: event.client.slug,
				externalUrl: event.externalLandingPageUrl,
			}),
		)
	}

	return {
		id,
		user,
		event,
		locale,
		guest,
		apiKey: process.env.GOOGLE_MAPS_API_KEY,
		recommendedFonts,
	}
}

export async function action({request}: ActionFunctionArgs) {
	const formData = await validatePostRequest(request)
	const submission = await parseWithZod(formData, {
		schema: RsvpSchema.transform(async (data, ctx) => {
			const email = data.email.trim().toLowerCase()
			const guest = data.token
				? await prisma.guest.findFirst({
						where: {token: data.token, eventId: data.eventId},
						select: {
							id: true,
							token: true,
							contact: {select: {firstName: true}},
						},
					})
				: email
					? await prisma.guest.findFirst({
							where: {contact: {email}, eventId: data.eventId},
							select: {
								id: true,
								token: true,
								contact: {select: {firstName: true}},
							},
						})
					: null
			const event = await prisma.event.findUnique({
				where: {id: data.eventId},
				select: {
					id: true,
					title: true,
					startDate: true,
					endDate: true,
					timezone: true,
					externalLandingPageUrl: true,
					client: {
						select: {
							id: true,
							slug: true,
							customerIoApiKey: true,
							customerIoSiteId: true,
							customerIoRegion: true,
							customerIoEnabled: true,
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
			})
			if (!event) {
				ctx.addIssue({
					path: [''],
					code: z.ZodIssueCode.custom,
					message: "Event doesn't exist",
				})
				return z.NEVER
			}
			const now = toZonedTime(new Date(), event.timezone)
			const endDate = toZonedTime(event.endDate, event.timezone)
			const past = isAfter(now, endDate)
			if (past) {
				ctx.addIssue({
					path: [''],
					code: z.ZodIssueCode.custom,
					message: 'Event has already ended',
				})
				return z.NEVER
			}
			return {
				...data,
				email,
				guest,
				event,
			}
		}),
		async: true,
	})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: submission.status === 'error' ? 400 : 200,
		})
	}

	const rsvpSession = await rsvpStorage.getSession(
		request.headers.get('cookie'),
	)
	const {guest, event, ...rest} = submission.value
	const {client} = event
	const cio =
		client.customerIoApiKey &&
		client.customerIoSiteId &&
		client.customerIoRegion &&
		client.customerIoEnabled
			? new TrackClient(client.customerIoSiteId, client.customerIoApiKey, {
					region:
						client.customerIoRegion === CustomerIoRegion.EU
							? RegionEU
							: RegionUS,
				})
			: null
	if (guest?.id) {
		await prisma.guest
			.update({
				where: {id: guest.id, eventId: event.id},
				data: {
					rsvp: rest.intent,
					rsvpedAt: new Date(),
				},
			})
			.catch(async () => {
				throw data(
					{
						status: 'error',
						result: submission.reply({
							formErrors: ['Something went wrong'],
						}),
					} as const,
					{
						status: 400,
						headers: await createToastHeaders({
							status: 'error',
							title: 'Something went wrong',
							description: "We couldn't save your RSVP",
						}),
					},
				)
			})
		rsvpSession.set(rsvpKey, guest.id)
		cio
			?.identify(guest.id, {
				email: rest.email,
				first_name: rest.firstName,
				last_name: rest.lastName,
			})
			.then(() => {
				cio?.track(guest.id, {
					name: 'rsvp',
					data: {
						event_id: event.id,
						event_name: event.title,
						rsvp: rest.intent,
					},
				})
			})

		const qrcode =
			rest.intent === Rsvp.YES ? await QrCode.toDataURL(guest.id) : null
		await sendEmail({
			to: rest.email,
			subject: 'RSVP Confirmation',
			react: (
				<RsvpEmail
					rsvp={rest.intent}
					event={event}
					token={guest.token}
					qrCodeUrl={qrcode}
				/>
			),
		})

		return data({status: 'success', result: submission.value} as const, {
			status: 200,
			headers: combineHeaders(
				await createToastHeaders({
					status: 'success',
					title: 'Thank you for your RSVP',
					description:
						rest.intent === Rsvp.YES
							? "We can't wait to see you at the event!"
							: Rsvp.MAYBE
								? 'We hope to see you at the event'
								: "We're sorry you can't make it to the event",
				}),
				{
					'set-cookie': await rsvpStorage.commitSession(rsvpSession),
				},
			),
		})
	}

	const result = await prisma.contact
		.create({
			data: {
				firstName: rest.firstName,
				lastName: rest.lastName,
				email: rest.email,
				clientId: event?.client.id,
				guests: {
					create: {
						eventId: event.id,
						rsvp: rest.intent,
						channel: Channel.EMAIL,
						rsvpedAt: new Date(),
					},
				},
			},
			select: {
				guests: {select: {id: true, token: true}},
			},
		})
		.catch(async () => {
			throw data(
				{
					status: 'error',
					result: submission.reply({
						formErrors: ['Something went wrong'],
					}),
				} as const,
				{
					status: 400,
					headers: await createToastHeaders({
						status: 'error',
						title: 'Something went wrong',
						description: "We couldn't save your RSVP",
					}),
				},
			)
		})

	const newGuest = result.guests[0]
	rsvpSession.set(rsvpKey, newGuest?.id)
	const qrcode =
		rest.intent === Rsvp.YES ? await QrCode.toDataURL(newGuest?.id) : null
	await sendEmail({
		to: rest.email,
		subject: 'RSVP Confirmation',
		react: (
			<RsvpEmail
				rsvp={rest.intent}
				event={event}
				token={newGuest?.token}
				qrCodeUrl={qrcode}
			/>
		),
	})

	cio
		?.identify(newGuest.id, {
			email: rest.email,
			first_name: rest.firstName,
			last_name: rest.lastName,
		})
		.then(() => {
			cio?.track(newGuest.id, {
				name: 'rsvp',
				data: {
					event_id: event.id,
					event_name: event.title,
					rsvp: rest.intent,
				},
			})
		})
	return data({status: 'success', result: submission.value} as const, {
		status: 201,
		headers: combineHeaders(
			await createToastHeaders({
				status: 'success',
				title: 'Thank you for your RSVP',
				description:
					rest.intent === Rsvp.YES
						? "We can't wait to see you at the event!"
						: Rsvp.MAYBE
							? 'We hope to see you at the event'
							: "We're sorry you can't make it to the event",
			}),
			{
				'set-cookie': await rsvpStorage.commitSession(rsvpSession),
			},
		),
	})
}

export default function PublicEvent() {
	const {user, event, guest} = useLoaderData<typeof loader>()
	const [eventConfig, setEventConfig] = useState<EventConfigWithoutId | null>(
		event.eventConfig,
	)
	const now = toZonedTime(new Date(), event.timezone)
	const endDate = toZonedTime(event.endDate, event.timezone)
	const past = isAfter(now, endDate)

	const bgColor = eventConfig?.bgColor
	useEffect(() => {
		if (bgColor) document.body.style.backgroundColor = bgColor
	}, [bgColor])

	const rsvped = guest?.rsvp
	const actionData = useActionData<typeof action>()

	const [imageLoaded, setImageLoaded] = useState(false)

	const [rsvpOpen, setRsvpOpen] = useState(false)

	const isUserInOrg = user !== null && user.client.id === event.client.id

	const lowContrastStatusByField = {
		title: isLowContrast(
			eventConfig?.titleColor ?? '#ea560c',
			eventConfig?.bgColor ?? '#ffffff',
		),
		accent: isLowContrast(
			eventConfig?.accentColor ?? '#ea560c',
			eventConfig?.bgColor ?? '#ffffff',
		),
		text: isLowContrast(
			eventConfig?.textColor ?? '#000000',
			eventConfig?.bgColor ?? '#ffffff',
		),
	}

	const [form, fields] = useForm({
		constraint: getZodConstraint(RsvpSchema),
		lastResult: actionData?.status === 'error' ? actionData : undefined,
		defaultValue: {
			firstName: guest?.contact?.firstName,
			lastName: guest?.contact?.lastName,
			email: guest?.contact?.email,
			token: guest?.token,
			eventId: event.id,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: RsvpSchema})
		},
	})
	useEffect(() => {
		if (actionData?.status === 'success') {
			setRsvpOpen(false)
		}
	}, [actionData])

	const [configFormOpen, setConfigFormOpen] = useState(false)

	return (
		<Sheet open={configFormOpen} onOpenChange={setConfigFormOpen}>
			<SheetContent
				className="sm:max-w-[400px] bg-white"
				overlay={false}
				forceMount
			>
				<SheetHeader>
					<SheetTitle>Customise Event Page</SheetTitle>
				</SheetHeader>

				<EventConfigForm
					setOpen={setConfigFormOpen}
					previewEventConfig={setEventConfig}
				/>
				{Object.values(lowContrastStatusByField).some(Boolean) ? (
					<Alert variant="warning" className="mt-4">
						<Alert01Icon className="size-4" />
						<AlertTitle>Low contrast detected</AlertTitle>
						<AlertDescription>
							Low contrast has been detected in the following:{' '}
							{Object.entries(lowContrastStatusByField)
								.filter(([, status]) => status)
								.map(
									([fieldName]) =>
										fieldName[0].toUpperCase() + fieldName.slice(1) + ' color',
								)
								.join(', ')}
						</AlertDescription>
					</Alert>
				) : null}
			</SheetContent>
			<div className="w-full flex justify-center">
				<div className="max-w-screen-xl grow">
					<div className="grid grid-cols-1 md:grid-cols-2 place-content-center gap-10 w-full">
						<div className="flex flex-col gap-6">
							<div className="flex md:hidden items-center justify-between w-full">
								<H1
									style={
										eventConfig
											? {
													color: eventConfig.titleColor,
													fontFamily:
														eventConfig.titleFont !== 'default'
															? `'${eventConfig.titleFont.split('#')[0]}', ${eventConfig.titleFont.split('#')[1]}`
															: '',
												}
											: {}
									}
									className={cn(
										RelativeFontSizeValuesByType.title[
											(eventConfig?.titleFontSize ??
												'larger') as keyof RelativeFontSizeValues
										].toTailwindCn,
									)}
								>
									{event.title}
								</H1>
								{isUserInOrg ? (
									<Button
										type="button"
										variant="ghost"
										onClick={() => setConfigFormOpen(true)}
									>
										<Settings02Icon
											className="w-[18px] h-auto aspect-square"
											style={eventConfig ? {color: eventConfig.textColor} : {}}
										/>
									</Button>
								) : null}
							</div>
							<div
								className={cn('w-full rounded-lg', {
									'bg-secondary-100': !event.image?.variants[0]?.url,
								})}
							>
								<AspectRatio
									ratio={16 / 9}
									className="flex items-center justify-center"
								>
									{event.image?.variants?.[0]?.url ? (
										<img
											src={event.image.variants[0].url}
											alt={event.title}
											onLoad={() => setImageLoaded(true)}
											loading="lazy"
											className={cn(
												'w-full h-full object-cover object-center rounded-lg',
												{
													'animate-bg-pulse': !imageLoaded,
												},
											)}
										/>
									) : (
										<LocalistaEnvelope className="size-1/6" />
									)}
								</AspectRatio>
							</div>
							{event.externalRsvpUrl ? (
								<Link
									to={event.externalRsvpUrl}
									target="_blank"
									className={buttonVariants()}
								>
									RSVP
								</Link>
							) : past ? null : (
								<Dialog open={rsvpOpen} onOpenChange={setRsvpOpen}>
									<DialogTrigger
										className={buttonVariants({
											variant:
												rsvped === Rsvp.YES
													? 'success'
													: rsvped === Rsvp.NO
														? 'destructive'
														: 'primary',
										})}
										style={
											eventConfig
												? {
														fontFamily:
															eventConfig.textFont !== 'default'
																? `'${eventConfig.textFont.split('#')[0]}', ${eventConfig.textFont.split('#')[1]}`
																: '',
														backgroundColor: `${eventConfig.btnColor} !important`,
														color: `${isHighLuminance(eventConfig.btnColor) ? '#000000' : '#FFFFFF'} !important`,
													}
												: {}
										}
									>
										{rsvped === Rsvp.YES ? (
											<>
												GOING <CheckmarkCircle02Icon className="ml-2 size-4" />
											</>
										) : rsvped === Rsvp.NO ? (
											<>
												NOT GOING <CancelCircleIcon className="ml-2 size-4" />
											</>
										) : (
											<>RSVP</>
										)}
									</DialogTrigger>
									<DialogContent>
										<DialogHeader className="flex-row items-center gap-3">
											<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-secondary-100">
												<Calendar03Icon
													className="size-6 text-primary-600"
													aria-hidden="true"
												/>
											</div>
											<DialogTitle className="!m-0">Are you going?</DialogTitle>
										</DialogHeader>
										<Form {...getFormProps(form)} method="POST">
											{fields.token.initialValue ? (
												<input
													{...getInputProps(fields.token, {type: 'hidden'})}
												/>
											) : null}
											<input
												{...getInputProps(fields.eventId, {type: 'hidden'})}
											/>
											<Field
												inputProps={{
													...getInputProps(fields.email, {type: 'text'}),
													placeholder: 'Email',
													autoFocus: true,
												}}
												labelProps={{
													children: 'Email',
													htmlFor: fields.email.id,
												}}
												errors={fields.email.errors}
											/>
											<div className="grid grid-cols-2 gap-3">
												<Field
													inputProps={{
														...getInputProps(fields.firstName, {type: 'text'}),
														placeholder: 'First name',
													}}
													labelProps={{
														children: 'First name',
														htmlFor: fields.firstName.id,
													}}
													errors={fields.firstName.errors}
													className="col-span-2 sm:col-span-1"
												/>
												<Field
													inputProps={{
														...getInputProps(fields.lastName, {type: 'text'}),
														placeholder: 'Last name',
													}}
													labelProps={{
														children: 'Last name',
														htmlFor: fields.lastName.id,
													}}
													errors={fields.lastName.errors}
													className="col-span-2 sm:col-span-1"
												/>
											</div>
											<div className="grid grid-cols-3 gap-3 place-items-center">
												<Button
													type="submit"
													name="intent"
													value={Rsvp.YES}
													className="uppercase bg-transparent !text-emerald-600 hover:!text-white hover:bg-emerald-600 border border-emerald-600 outline-emerald-600 w-full"
												>
													going <Tick02Icon className="ml-2 size-4" />
												</Button>
												<Button
													type="submit"
													name="intent"
													value={Rsvp.MAYBE}
													variant="default"
													className="uppercase !text-gray-300 hover:!text-gray-900 outline-gray-300 w-full"
												>
													maybe <UserQuestion02Icon className="ml-2 size-4" />
												</Button>
												<Button
													type="submit"
													name="intent"
													value={Rsvp.NO}
													className="uppercase bg-transparent !text-destructive hover:bg-destructive hover:!text-white border !border-destructive w-full"
												>
													not going <Cancel01Icon className="ml-2 size-4" />
												</Button>
											</div>
											<ErrorList errors={form.errors} />
										</Form>
									</DialogContent>
								</Dialog>
							)}
							<EventTimeAndLocation className="flex-col flex gap-6 md:hidden" />
							<div>
								<h2
									className={cn(
										'text-base font-semibold leading-7 text-primary mb-3',
										RelativeFontSizeValuesByType.accent[
											(eventConfig?.accentFontSize ??
												'larger') as keyof RelativeFontSizeValues
										].toTailwindCn,
									)}
									style={
										eventConfig
											? {
													color: eventConfig.accentColor,
													fontFamily:
														eventConfig.accentFont !== 'default'
															? `'${eventConfig.accentFont.split('#')[0]}', ${eventConfig.accentFont.split('#')[1]}`
															: '',
												}
											: {}
									}
								>
									Hosted by
								</h2>
								<p
									className={cn(
										'font-semibold',
										RelativeFontSizeValuesByType.text[
											(eventConfig?.textFontSize ??
												'normal') as keyof RelativeFontSizeValues
										].toTailwindCn,
									)}
									style={
										eventConfig
											? {
													color: eventConfig.textColor,
													fontFamily:
														eventConfig.textFont !== 'default'
															? `'${eventConfig.textFont.split('#')[0]}', ${eventConfig.textFont.split('#')[1]}`
															: '',
												}
											: {}
									}
								>
									{event.client.name}
								</p>
							</div>
							{eventConfig && !eventConfig.showAttendance ? null : (
								<div>
									<div className="flex w-full items-center justify-between mb-3">
										<h2
											className={cn(
												'text-base font-semibold leading-7 text-primary',
												RelativeFontSizeValuesByType.accent[
													(eventConfig?.accentFontSize ??
														'larger') as keyof RelativeFontSizeValues
												].toTailwindCn,
											)}
											style={
												eventConfig
													? {
															color: eventConfig.accentColor,
															fontFamily:
																eventConfig.accentFont !== 'default'
																	? `'${eventConfig.accentFont.split('#')[0]}', ${eventConfig.accentFont.split('#')[1]}`
																	: '',
														}
													: {}
											}
										>
											{event.guests.length} Going
										</h2>
									</div>
									<div className="flex -gap-2">
										{event.guests.slice(0, 10).map((guest, index) => (
											<GuestAvatar
												contact={guest.contact}
												key={guest.id}
												index={index}
											/>
										))}
										{event.guests.length > 10 ? <span>...</span> : null}
									</div>
								</div>
							)}
							{event.description ? (
								<div>
									<h2
										className={cn(
											'font-semibold leading-7 text-primary mb-3 text-base',
											RelativeFontSizeValuesByType.accent[
												(eventConfig?.accentFontSize ??
													'larger') as keyof RelativeFontSizeValues
											].toTailwindCn,
										)}
										style={
											eventConfig
												? {
														color: eventConfig.accentColor,
														fontFamily:
															eventConfig.accentFont !== 'default'
																? `'${eventConfig.accentFont.split('#')[0]}', ${eventConfig.accentFont.split('#')[1]}`
																: '',
													}
												: {}
										}
									>
										Description
									</h2>
									{/* TODO: font size application not working on dangerously set html*/}
									<div
										className={cn(
											'prose prose-body lg:prose-xl [&>p]:leading-6',
											RelativeFontSizeValuesByType.text[
												(eventConfig?.textFontSize ??
													'normal') as keyof RelativeFontSizeValues
											].toTailwindCn,
										)}
										style={
											eventConfig
												? {
														color: eventConfig.textColor,
														fontFamily:
															eventConfig.textFont !== 'default'
																? `'${eventConfig.textFont.split('#')[0]}', ${eventConfig.textFont.split('#')[1]}`
																: '',
														fontSize:
															eventConfig.textFontSize === 'smaller'
																? '0.75rem !important'
																: eventConfig.textFontSize === 'larger'
																	? '1.25rem !important'
																	: '',
													}
												: {}
										}
										dangerouslySetInnerHTML={{
											__html: event.description,
										}}
									/>
								</div>
							) : null}
						</div>
						<div className="flex flex-col gap-6">
							<div className="hidden md:flex items-center w-full justify-between">
								<H1
									style={
										eventConfig
											? {
													color: eventConfig.titleColor,
													fontFamily:
														eventConfig.titleFont !== 'default'
															? `'${eventConfig.titleFont.split('#')[0]}', ${eventConfig.titleFont.split('#')[1]}`
															: '',
												}
											: {}
									}
									className={cn(
										RelativeFontSizeValuesByType.title[
											(eventConfig?.titleFontSize ??
												'larger') as keyof RelativeFontSizeValues
										].toTailwindCn,
									)}
								>
									{event.title}
								</H1>
								{isUserInOrg ? (
									<Button
										type="button"
										variant="ghost"
										onClick={() => setConfigFormOpen(true)}
									>
										<Settings02Icon
											className="w-[24px] h-auto aspect-square"
											style={eventConfig ? {color: eventConfig.textColor} : {}}
										/>
									</Button>
								) : null}
							</div>
							<EventTimeAndLocation className="flex-col gap-6 hidden md:flex" />
						</div>
					</div>
				</div>
			</div>
		</Sheet>
	)
}
