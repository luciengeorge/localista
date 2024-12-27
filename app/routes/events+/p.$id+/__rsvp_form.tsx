// import {
// 	getFormProps,
// 	getInputProps,
// 	useForm,
// 	useInputControl,
// } from '@conform-to/react'
// import {getZodConstraint, parseWithZod} from '@conform-to/zod'
// import {invariantResponse} from '@epic-web/invariant'
// import {
// 	Calendar03Icon,
// 	Cancel01Icon,
// 	CancelCircleIcon,
// 	CheckmarkCircle02Icon,
// 	Tick02Icon,
// 	UserQuestion02Icon,
// } from '@hugeicons/react'
// import {Channel, CustomerIoRegion, Rsvp} from '@prisma/client'
// import {render} from '@react-email/render'
// import {type ActionFunctionArgs} from '@remix-run/node'
// import {data, useActionData, useLoaderData} from '@remix-run/react'
// import {RegionEU, RegionUS, TrackClient} from 'customerio-node'
// import {isAfter} from 'date-fns'
// import {toZonedTime} from 'date-fns-tz'
// import * as QrCode from 'qrcode'
// import {useEffect, useState} from 'react'
// import {useSpinDelay} from 'spin-delay'
// import {serverOnly$} from 'vite-env-only/macros'
// import {z} from 'zod'
// import {
// 	HARMONY_HOME_CLIENT_ID,
// 	HARMONY_HOME_TEST_EVENT_ID,
// 	RsvpEmail,
// } from '~/components/emails/rsvp_email'
// import {ErrorList, Field, Form} from '~/components/forms'
// import {Label} from '~/components/label'
// import {Spinner} from '~/components/spinner'
// import {Button, buttonVariants} from '~/components/ui/button'
// import {
// 	Dialog,
// 	DialogContent,
// 	DialogHeader,
// 	DialogTitle,
// 	DialogTrigger,
// } from '~/components/ui/dialog'
// import {RadioGroup, RadioGroupItem} from '~/components/ui/radio-group'
// import {
// 	type PreviewEventConfig,
// 	type loader as publicEventLoader,
// } from '~/routes/events+/p.$id+/_index'
// import {setAppsignalError} from '~/utils/appsignal.server'
// import {EmailSchema} from '~/utils/auth_schemas'
// import {isHighLuminance} from '~/utils/colors'
// import {RSVP_KEY, rsvpStorage} from '~/utils/cookies/rsvp.server'
// import {createToastHeaders} from '~/utils/cookies/toast.server'
// import {prisma} from '~/utils/db.server'
// import {sendEmail} from '~/utils/resend.server.ts'
// import {sendEmail as sendEmailEngine} from '~/utils/email_engine.server'
// import {createCalendarEvent} from '~/utils/event.server'
// import {formatAddress} from '~/utils/event_address'
// import {validatePostRequest} from '~/utils/forms.server'
// import {cn, combineHeaders, useIsPending} from '~/utils/misc'
// import {getData} from '~/utils/response.server'

// const RsvpSchema = z.object({
// 	token: z.string().optional(),
// 	firstName: z.string(),
// 	lastName: z.string(),
// 	email: EmailSchema,
// 	intent: z.enum([Rsvp.YES, Rsvp.MAYBE, Rsvp.NO]),
// 	eventId: z.string(),
// })

// export const action = serverOnly$(async function ({
// 	request,
// }: ActionFunctionArgs) {
// 	try {
// 		const formData = await validatePostRequest(request)
// 		const submission = await parseWithZod(formData, {
// 			schema: RsvpSchema.transform(async data => {
// 				const email = data.email.trim().toLowerCase()
// 				const guest = data.token
// 					? await prisma.guest.findFirst({
// 							where: {token: data.token, eventId: data.eventId},
// 							select: {
// 								id: true,
// 								token: true,
// 								contact: {select: {firstName: true}},
// 							},
// 						})
// 					: email
// 						? await prisma.guest.findFirst({
// 								where: {contact: {email}, eventId: data.eventId},
// 								select: {
// 									id: true,
// 									token: true,
// 									contact: {select: {firstName: true}},
// 								},
// 							})
// 						: null
// 				const event = await prisma.event.findUnique({
// 					where: {id: data.eventId},
// 					select: {
// 						id: true,
// 						title: true,
// 						description: true,
// 						startDate: true,
// 						endDate: true,
// 						timezone: true,
// 						capacity: true,
// 						externalLandingPageUrl: true,
// 						user: {
// 							select: {
// 								firstName: true,
// 								lastName: true,
// 								email: true,
// 							},
// 						},
// 						address: {
// 							select: {
// 								street: true,
// 								street2: true,
// 								city: true,
// 								state: true,
// 								postalCode: true,
// 								country: true,
// 								latitude: true,
// 								longitude: true,
// 							},
// 						},
// 						_count: {select: {guests: true}},
// 						client: {
// 							select: {
// 								id: true,
// 								defaultEmailAccount: {
// 									select: {
// 										accountId: true,
// 										email: true,
// 										user: {
// 											select: {
// 												firstName: true,
// 												lastName: true,
// 											},
// 										},
// 									},
// 								},
// 								slug: true,
// 								customerIoApiKey: true,
// 								customerIoSiteId: true,
// 								customerIoRegion: true,
// 								customerIoEnabled: true,
// 							},
// 						},
// 						image: {
// 							select: {
// 								id: true,
// 								variants: {
// 									select: {
// 										url: true,
// 									},
// 								},
// 							},
// 						},
// 					},
// 				})
// 				return {
// 					...data,
// 					email,
// 					guest,
// 					event,
// 				}
// 			}),
// 			async: true,
// 		})

// 		if (submission.status !== 'success') {
// 			return await getData({
// 				status: 'error',
// 				statusCode: 400,
// 				result: submission.reply(),
// 				toast: {
// 					description: 'Invalid form submission',
// 				},
// 			})
// 		}

// 		const {guest: initialGuest, event, ...rest} = submission.value

// 		invariantResponse(event, 'Event not found', {status: 404})

// 		const soldOut =
// 			!initialGuest &&
// 			event.capacity !== null &&
// 			event._count.guests >= event.capacity
// 		if (soldOut)
// 			return data(
// 				{status: 'success', result: submission.reply()},
// 				{
// 					headers: await createToastHeaders({
// 						status: 'error',
// 						description: 'This event is sold out',
// 					}),
// 					status: 403,
// 				},
// 			)

// 		const now = toZonedTime(new Date(), event.timezone)
// 		const endDate = toZonedTime(event.endDate, event.timezone)
// 		const past = isAfter(now, endDate)
// 		if (past)
// 			return await getData({
// 				status: 'error',
// 				statusCode: 403,
// 				toast: {
// 					description: 'This event has ended',
// 				},
// 			})

// 		const rsvpSession = await rsvpStorage.getSession(
// 			request.headers.get('cookie'),
// 		)

// 		const {client} = event
// 		const cio =
// 			client.customerIoApiKey &&
// 			client.customerIoSiteId &&
// 			client.customerIoRegion &&
// 			client.customerIoEnabled
// 				? new TrackClient(client.customerIoSiteId, client.customerIoApiKey, {
// 						region:
// 							client.customerIoRegion === CustomerIoRegion.EU
// 								? RegionEU
// 								: RegionUS,
// 					})
// 				: null

// 		const eventContent = await createCalendarEvent({
// 			id: event.id,
// 			title: event.title,
// 			description: event.description || '',
// 			location: event.address ? formatAddress(event.address) : '',
// 			startTime: event.startDate,
// 			endTime: event.endDate,
// 			organizer: {
// 				name: `${event.user.firstName} ${event.user.lastName}`,
// 				email: event.user.email,
// 			},
// 			status: 'CONFIRMED',
// 			geo:
// 				event.address?.latitude && event.address?.longitude
// 					? {
// 							lat: event.address.latitude,
// 							lon: event.address.longitude,
// 						}
// 					: undefined,
// 		})
// 		const french =
// 			event.client.id === HARMONY_HOME_CLIENT_ID ||
// 			event.id === HARMONY_HOME_TEST_EVENT_ID

// 		const subject =
// 			rest.intent === Rsvp.YES
// 				? french
// 					? 'Confirmation de votre RSVP'
// 					: 'RSVP Confirmation'
// 				: rest.intent === Rsvp.NO
// 					? french
// 						? 'Désolé de votre absence'
// 						: "We're sorry you can't make it"
// 					: french
// 						? 'Nous espérons vous recevoir'
// 						: 'Hope you can make it'
// 		if (initialGuest?.id) {
// 			await prisma.guest.update({
// 				where: {id: initialGuest.id, eventId: event.id},
// 				data: {
// 					rsvp: rest.intent,
// 					rsvpedAt: new Date(),
// 				},
// 			})

// 			rsvpSession.set(RSVP_KEY, initialGuest.id)
// 			cio
// 				?.identify(initialGuest.id, {
// 					email: rest.email,
// 					first_name: rest.firstName,
// 					last_name: rest.lastName,
// 				})
// 				.then(() => {
// 					cio?.track(initialGuest.id, {
// 						name: 'rsvp',
// 						data: {
// 							event_id: event.id,
// 							event_name: event.title,
// 							rsvp: rest.intent,
// 						},
// 					})
// 				})

// 			const qrcode =
// 				rest.intent === Rsvp.YES
// 					? await QrCode.toDataURL(initialGuest.id)
// 					: null

// 			if (client.defaultEmailAccount?.email) {
// 				const html = render(
// 					<RsvpEmail
// 						rsvp={rest.intent}
// 						event={event}
// 						token={initialGuest.token}
// 						qrCodeUrl={qrcode}
// 					/>,
// 				)
// 				const text = render(
// 					<RsvpEmail
// 						rsvp={rest.intent}
// 						event={event}
// 						token={initialGuest.token}
// 						qrCodeUrl={qrcode}
// 					/>,
// 					{plainText: true},
// 				)
// 				await sendEmailEngine({
// 					accountId: client.defaultEmailAccount.accountId,
// 					from: {
// 						name: `${client.defaultEmailAccount.user.firstName} ${client.defaultEmailAccount.user.lastName}`,
// 						address: client.defaultEmailAccount.email,
// 					},
// 					to: {
// 						name: `${rest.firstName} ${rest.lastName}`,
// 						address: rest.email,
// 					},
// 					subject,
// 					html,
// 					text,
// 					attachments:
// 						rest.intent === Rsvp.YES
// 							? [
// 									{
// 										filename: 'event.ics',
// 										content: eventContent,
// 										contentType: 'text/calendar',
// 										contentDisposition: 'attachment',
// 									},
// 								]
// 							: [],
// 				})
// 			} else {
// 				await sendEmail({
// 					to: rest.email,
// 					subject,
// 					attachments:
// 						rest.intent === Rsvp.YES
// 							? [
// 									{
// 										filename: 'event.ics',
// 										content: eventContent,
// 									},
// 								]
// 							: [],
// 					react: (
// 						<RsvpEmail
// 							rsvp={rest.intent}
// 							event={event}
// 							token={initialGuest.token}
// 							qrCodeUrl={qrcode}
// 						/>
// 					),
// 				})
// 			}

// 			return data({status: 'success', result: submission.reply()} as const, {
// 				status: 200,
// 				headers: combineHeaders(
// 					await createToastHeaders({
// 						status: 'success',
// 						title: 'Thank you for your RSVP',
// 						description:
// 							rest.intent === Rsvp.YES
// 								? "We can't wait to see you at the event!"
// 								: Rsvp.MAYBE
// 									? 'We hope to see you at the event'
// 									: "We're sorry you can't make it to the event",
// 					}),
// 					{
// 						'set-cookie': await rsvpStorage.commitSession(rsvpSession),
// 					},
// 				),
// 			})
// 		}

// 		const contact = await prisma.contact.upsert({
// 			where: {
// 				clientId_email: {clientId: event?.client.id, email: rest.email},
// 			},
// 			create: {
// 				firstName: rest.firstName,
// 				lastName: rest.lastName,
// 				email: rest.email,
// 				clientId: event?.client.id,
// 			},
// 			update: {
// 				firstName: rest.firstName,
// 				lastName: rest.lastName,
// 			},
// 			select: {
// 				id: true,
// 			},
// 		})
// 		const guest = await prisma.guest.upsert({
// 			where: {
// 				eventId_contactId: {
// 					eventId: event.id,
// 					contactId: contact.id,
// 				},
// 			},
// 			create: {
// 				eventId: event.id,
// 				contactId: contact.id,
// 				rsvp: rest.intent,
// 				channel: Channel.EMAIL,
// 				rsvpedAt: new Date(),
// 			},
// 			update: {
// 				rsvp: rest.intent,
// 				channel: Channel.EMAIL,
// 				rsvpedAt: new Date(),
// 			},
// 			select: {id: true, token: true},
// 		})
// 		rsvpSession.set(RSVP_KEY, guest.id)
// 		const qrcode =
// 			rest.intent === Rsvp.YES ? await QrCode.toDataURL(guest.id) : null

// 		if (client.defaultEmailAccount?.email) {
// 			const html = render(
// 				<RsvpEmail
// 					rsvp={rest.intent}
// 					event={event}
// 					token={guest.token}
// 					qrCodeUrl={qrcode}
// 				/>,
// 			)
// 			const text = render(
// 				<RsvpEmail
// 					rsvp={rest.intent}
// 					event={event}
// 					token={guest.token}
// 					qrCodeUrl={qrcode}
// 				/>,
// 				{plainText: true},
// 			)
// 			await sendEmailEngine({
// 				accountId: client.defaultEmailAccount.accountId,
// 				from: {
// 					name: `${client.defaultEmailAccount.user.firstName} ${client.defaultEmailAccount.user.lastName}`,
// 					address: client.defaultEmailAccount.email,
// 				},
// 				to: {
// 					name: `${rest.firstName} ${rest.lastName}`,
// 					address: rest.email,
// 				},
// 				subject: 'RSVP Confirmation',
// 				html,
// 				text,
// 				attachments:
// 					rest.intent === Rsvp.YES
// 						? [
// 								{
// 									filename: 'event.ics',
// 									content: eventContent,
// 									contentType: 'text/calendar',
// 									contentDisposition: 'attachment',
// 								},
// 							]
// 						: [],
// 			})
// 		} else {
// 			await sendEmail({
// 				to: rest.email,
// 				subject: 'RSVP Confirmation',
// 				attachments:
// 					rest.intent === Rsvp.YES
// 						? [
// 								{
// 									filename: 'event.ics',
// 									content: eventContent,
// 								},
// 							]
// 						: [],
// 				react: (
// 					<RsvpEmail
// 						rsvp={rest.intent}
// 						event={event}
// 						token={guest.token}
// 						qrCodeUrl={qrcode}
// 					/>
// 				),
// 			})
// 		}

// 		cio
// 			?.identify(guest.id, {
// 				email: rest.email,
// 				first_name: rest.firstName,
// 				last_name: rest.lastName,
// 			})
// 			.then(() => {
// 				cio?.track(guest.id, {
// 					name: 'rsvp',
// 					data: {
// 						event_id: event.id,
// 						event_name: event.title,
// 						rsvp: rest.intent,
// 					},
// 				})
// 			})
// 		return await getData({
// 			status: 'success',
// 			result: submission.reply(),
// 			toast: {
// 				title: 'Thank you for your RSVP',
// 				description:
// 					rest.intent === Rsvp.YES
// 						? "We can't wait to see you at the event!"
// 						: Rsvp.MAYBE
// 							? 'We hope to see you at the event'
// 							: "We're sorry you can't make it to the event",
// 			},
// 			headers: [
// 				{
// 					'Set-cookie': await rsvpStorage.commitSession(rsvpSession),
// 				},
// 			],
// 		})
// 	} catch (error) {
// 		if (error instanceof Response) throw error
// 		setAppsignalError(error, {
// 			message: 'rsvp_form action error',
// 			category: 'rsvp_form',
// 		})
// 		return await getData({
// 			status: 'error',
// 			toast: {
// 				title: 'Something went wrong',
// 				description: "We couldn't save your RSVP",
// 			},
// 		})
// 	}
// })

// export function RsvpForm({
// 	eventConfig,
// }: {
// 	eventConfig: PreviewEventConfig | null
// }) {
// 	const {event, guest} = useLoaderData<typeof publicEventLoader>()
// 	const rsvped = guest?.rsvp
// 	const actionData = useActionData<typeof action>()

// 	const [open, setOpen] = useState(false)
// 	const [form, fields] = useForm({
// 		constraint: getZodConstraint(RsvpSchema),
// 		lastResult: actionData?.status === 'error' ? actionData.result : undefined,
// 		defaultValue: {
// 			firstName: guest?.contact?.firstName,
// 			lastName: guest?.contact?.lastName,
// 			email: guest?.contact?.email,
// 			token: guest?.token,
// 			eventId: event.id,
// 		},
// 		onValidate({formData}) {
// 			return parseWithZod(formData, {schema: RsvpSchema})
// 		},
// 	})

// 	const intent = useInputControl(fields.intent)
// 	const isPending = useIsPending()
// 	const isLoading = useSpinDelay(isPending)

// 	useEffect(() => {
// 		if (actionData?.status === 'success') {
// 			setOpen(false)
// 		}
// 	}, [actionData])

// 	return (
// 		<Dialog open={open} onOpenChange={setOpen}>
// 			<DialogTrigger
// 				className={buttonVariants({
// 					variant:
// 						rsvped === Rsvp.YES
// 							? 'success'
// 							: rsvped === Rsvp.NO
// 								? 'destructive'
// 								: 'primary',
// 				})}
// 				style={
// 					eventConfig
// 						? {
// 								fontFamily:
// 									eventConfig.textFont !== 'default'
// 										? `'${eventConfig.textFont.split('#')[0]}', ${eventConfig.textFont.split('#')[1]}`
// 										: '',
// 								backgroundColor: `${eventConfig.btnColor} !important`,
// 								color: `${isHighLuminance(eventConfig.btnColor) ? '#000000' : '#FFFFFF'} !important`,
// 							}
// 						: {}
// 				}
// 			>
// 				{rsvped === Rsvp.YES ? (
// 					<>
// 						GOING <CheckmarkCircle02Icon className="size-4" />
// 					</>
// 				) : rsvped === Rsvp.NO ? (
// 					<>
// 						NOT GOING <CancelCircleIcon className="size-4" />
// 					</>
// 				) : rsvped === Rsvp.MAYBE ? (
// 					<>
// 						MAYBE <UserQuestion02Icon className="size-4" />
// 					</>
// 				) : (
// 					<>RSVP</>
// 				)}
// 			</DialogTrigger>
// 			<DialogContent>
// 				<div className="sm:flex sm:items-center">
// 					<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-secondary-100 sm:mx-0">
// 						<Calendar03Icon
// 							className="h-6 w-6 text-primary-600"
// 							aria-hidden="true"
// 						/>
// 					</div>
// 					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
// 						<DialogHeader>
// 							<DialogTitle>Are you going?</DialogTitle>
// 						</DialogHeader>
// 					</div>
// 				</div>
// 				<Form {...getFormProps(form)} method="POST">
// 					{fields.token.initialValue ? (
// 						<input {...getInputProps(fields.token, {type: 'hidden'})} />
// 					) : null}
// 					<input {...getInputProps(fields.eventId, {type: 'hidden'})} />
// 					<Field
// 						inputProps={{
// 							...getInputProps(fields.email, {type: 'text'}),
// 							placeholder: 'Email',
// 							autoFocus: true,
// 						}}
// 						labelProps={{
// 							children: 'Email',
// 							htmlFor: fields.email.id,
// 						}}
// 						errors={fields.email.errors}
// 					/>
// 					<div className="grid grid-cols-2 gap-3">
// 						<Field
// 							inputProps={{
// 								...getInputProps(fields.firstName, {type: 'text'}),
// 								placeholder: 'First name',
// 							}}
// 							labelProps={{
// 								children: 'First name',
// 								htmlFor: fields.firstName.id,
// 							}}
// 							errors={fields.firstName.errors}
// 							className="col-span-2 sm:col-span-1"
// 						/>
// 						<Field
// 							inputProps={{
// 								...getInputProps(fields.lastName, {type: 'text'}),
// 								placeholder: 'Last name',
// 							}}
// 							labelProps={{
// 								children: 'Last name',
// 								htmlFor: fields.lastName.id,
// 							}}
// 							errors={fields.lastName.errors}
// 							className="col-span-2 sm:col-span-1"
// 						/>
// 					</div>
// 					<Label htmlFor={fields.intent.id}>RSVP</Label>
// 					<RadioGroup
// 						defaultValue={intent.value}
// 						onValueChange={intent.change}
// 						id={fields.intent.id}
// 						className="flex w-full mt-2"
// 					>
// 						<div className="grid grid-cols-3 gap-3 w-full">
// 							<div className="flex items-center group">
// 								<RadioGroupItem
// 									value={Rsvp.YES}
// 									id={Rsvp.YES}
// 									className="hidden"
// 								/>
// 								<Label
// 									htmlFor={Rsvp.YES}
// 									className={cn(
// 										buttonVariants(),
// 										'uppercase bg-transparent text-emerald-600 hover:text-white hover:bg-emerald-600 border border-emerald-600 outline-emerald-600 w-full group-has-[:checked]:text-white group-has-[:checked]:bg-emerald-600',
// 									)}
// 								>
// 									Going <Tick02Icon className="size-4" />
// 								</Label>
// 							</div>
// 							<div className="flex items-center group">
// 								<RadioGroupItem
// 									value={Rsvp.MAYBE}
// 									id={Rsvp.MAYBE}
// 									className="hidden"
// 								/>
// 								<Label
// 									htmlFor={Rsvp.MAYBE}
// 									className={cn(
// 										buttonVariants({variant: 'default'}),
// 										'grow group-has-[:checked]:!border-gray-900',
// 									)}
// 								>
// 									Maybe <UserQuestion02Icon className="size-4" />
// 								</Label>
// 							</div>
// 							<div className="flex items-center group">
// 								<RadioGroupItem
// 									value={Rsvp.NO}
// 									id={Rsvp.NO}
// 									className="hidden"
// 								/>
// 								<Label
// 									htmlFor={Rsvp.NO}
// 									className={cn(
// 										buttonVariants(),
// 										'uppercase bg-transparent text-destructive hover:bg-destructive hover:text-white border border-destructive w-full group-has-[:checked]:text-white group-has-[:checked]:bg-destructive',
// 									)}
// 								>
// 									Not going <Cancel01Icon className="size-4" />
// 								</Label>
// 							</div>
// 						</div>
// 					</RadioGroup>
// 					<Button type="submit" className="w-full mt-4" disabled={isPending}>
// 						{rsvped ? 'UPDATE ' : ''}RSVP{' '}
// 						<Spinner className="size-4" active={isLoading} />
// 					</Button>
// 					<ErrorList errors={form.errors} />
// 				</Form>
// 			</DialogContent>
// 		</Dialog>
// 	)
// }
