import {
	CheckmarkCircle01Icon,
	MinusSignIcon,
	MultiplicationSignIcon,
} from '@hugeicons/react'
import {Link, useFetcher, useLoaderData, useNavigate} from '@remix-run/react'
import {useEffect, useState} from 'react'
import {parsePhoneNumber} from 'react-phone-number-input'

import {CustomContactPanelData} from '~/components/custom_contact_panel_data'
import {Badge} from '~/components/ui/badge'
import {ScrollArea} from '~/components/ui/scroll-area'
import {
	Sheet,
	SheetContent,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {useBreakpoint} from '~/hooks/use_breakpoint'
import {cn, formatDate} from '~/utils/misc'

import {invariantResponse} from '@epic-web/invariant'
import {type LoaderFunctionArgs} from '@remix-run/node'
import {ContactAvatar} from '~/components/contact_avatar'

import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {type loader as guestLoader} from '~/routes/api+/guests+/$id'
import {prisma} from '~/utils/db.server'

import {Button} from '~/components/ui/button'
import {type action as toggleGuestAction} from '~/routes/api+/workshop_sessions+/$id.toggle_guest'

export async function loader({params}: LoaderFunctionArgs) {
	const {guestId, workshopId, sessionId} = params

	invariantResponse(guestId, 'Guest ID is required', {status: 400})
	invariantResponse(sessionId, 'Session ID is required', {status: 400})
	invariantResponse(workshopId, 'Workshop ID is required', {status: 400})

	const session = await prisma.workshopSession.findUnique({
		where: {id: sessionId, workshop: {id: workshopId}},
		select: {
			endedAt: true,
			attendances: {
				select: {
					guest: {
						select: {
							id: true,
						},
					},
				},
			},
		},
	})

	invariantResponse(session, 'Session not found', {status: 404})

	const sessionEnded = session.endedAt !== null
	const isAttending = session.attendances.some(
		attendance => attendance.guest.id === guestId,
	)

	return {guestId, sessionId, isAttending, sessionEnded}
}

export default function GuestDetails() {
	const navigate = useNavigate()
	const {guestId, sessionId, isAttending, sessionEnded} =
		useLoaderData<typeof loader>()
	const [open, setOpen] = useState(true)

	const guestFetcher = useFetcher<typeof guestLoader>()
	const guest =
		guestFetcher.data?.status === 'success'
			? guestFetcher.data.guest
			: undefined
	const contact = guest?.contact

	const breakpoint = useBreakpoint()

	const csrfToken = useAuthenticityToken()
	const guestAttendanceFetcher = useFetcher<typeof toggleGuestAction>()

	async function toggleGuestAttendance(guestId: string) {
		if (guestAttendanceFetcher.state === 'idle') {
			const formData = new FormData()
			formData.append('csrf', csrfToken)
			formData.append('guestId', guestId)
			guestAttendanceFetcher.submit(formData, {
				action: `/api/workshop_sessions/${sessionId}/toggle_guest`,
				method: 'POST',
			})
		}
	}

	useEffect(() => {
		if (!guestId) return

		if (
			guestFetcher.state === 'idle' &&
			(!guestFetcher.data || guest?.id !== guestId)
		) {
			guestFetcher.load(`/api/guests/${guestId}`)
		}
	}, [guest?.id, guestId, guestFetcher])

	return guest && contact ? (
		<Sheet
			open={open}
			onOpenChange={open => {
				if (!open) {
					navigate('../', {
						preventScrollReset: true,
					})
					setOpen(false)
				}
			}}
		>
			<SheetContent
				className="bg-white rounded-t-3xl md:rounded-none height-85 md:fullscreen flex flex-col p-6"
				side={breakpoint.md ? 'right' : 'bottom'}
				forceMount
			>
				<SheetHeader className="flex items-center gap-x-2">
					<ContactAvatar contact={contact} className="size-12" />
					<SheetTitle>{`${contact.firstName} ${contact.lastName}`}</SheetTitle>
					<img src={guest.qrCodeUrl} alt="Guest QR code" className="size-32" />
				</SheetHeader>
				<ScrollArea className="w-full h-1/2 flex-grow">
					<div className="flex flex-col gap-y-2">
						<div className="py-5 sm:px-0 sm:py-0">
							<dl className="space-y-8 sm:space-y-0 sm:divide-y sm:divide-gray-200">
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Email
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
										<Link
											to={`mailto:${contact.email}`}
											className="text-sm text-gray-500"
										>
											{contact.email}
										</Link>
									</dd>
								</div>
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Bio
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
										<p>
											{contact.description || (
												<MinusSignIcon className="text-gray-400" />
											)}
										</p>
									</dd>
								</div>
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Phone
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
										<span>
											{contact.phone ? (
												<Link to={`tel:${contact.phone}`}>
													{parsePhoneNumber(
														contact.phone,
													)?.formatInternational() || contact.phone}
												</Link>
											) : (
												<MinusSignIcon className="text-gray-400" />
											)}
										</span>
									</dd>
								</div>
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Birthday
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
										<span>
											{contact.birthdate ? (
												<time dateTime={contact.birthdate}>
													{formatDate(contact.birthdate)}
												</time>
											) : (
												<MinusSignIcon className="text-gray-400" />
											)}
										</span>
									</dd>
								</div>
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Instagram Handle
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
										<span>
											{contact.instagramHandle || (
												<MinusSignIcon className="text-gray-400" />
											)}
										</span>
									</dd>
								</div>
								<div className="sm:flex sm:px-6 sm:py-5 items-center">
									<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
										Tags
									</dt>
									<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
										{contact.contactTags.length === 0 ? (
											<MinusSignIcon className="text-gray-400" />
										) : (
											<div className="flex flex-wrap gap-2">
												{contact.contactTags.map(contactTag => (
													<Badge key={contactTag.id}>
														{contactTag.tag.name}
													</Badge>
												))}
											</div>
										)}
									</dd>
								</div>
								{contact.client.customFields.map(customField => (
									<CustomContactPanelData
										key={customField.id}
										customField={customField}
										contactId={contact.id}
										loading={false}
									/>
								))}
							</dl>
						</div>
					</div>
				</ScrollArea>
				<SheetFooter className="pt-2 border-t border-muted !flex-col gap-y-2">
					<Button
						variant="outline"
						type="button"
						disabled={guestAttendanceFetcher.state !== 'idle'}
						onClick={() => toggleGuestAttendance(guest.id)}
						className={cn(
							'group',
							isAttending
								? '!text-green-600 !bg-green-100 !border-green-600'
								: 'border border-primary',
						)}
					>
						{isAttending ? (
							<>
								{sessionEnded ? 'Attended' : 'Attending'} Workshop
								<MultiplicationSignIcon className="text-muted group-hover:text-destructive size-4 transition-colors" />
							</>
						) : (
							<>
								Mark as {sessionEnded ? 'Attended' : 'Attending'} Workshop
								<CheckmarkCircle01Icon className="text-muted group-hover:text-primary size-4" />
							</>
						)}
					</Button>
				</SheetFooter>
			</SheetContent>
		</Sheet>
	) : null
}
