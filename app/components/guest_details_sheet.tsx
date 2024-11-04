import {Logout01Icon, UserCheck02Icon} from '@hugeicons/react'
import {useFetcher, useParams, useSearchParams} from '@remix-run/react'
import {useCallback, useEffect, useRef, useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import placeholderImage from '~/assets/images/avatar-instagram.webp'
import {Button} from '~/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {type action as CheckInAction} from '~/routes/api+/guestlist+/check-in'
import {type action as NotGoingAction} from '~/routes/api+/guestlist+/not-going'
import {type GuestType} from '../routes/events+/$id_+/guestlist+/route'

export function GuestDetailsSheet({guest}: {guest: GuestType | null}) {
	const params = useParams()
	const eventId = params.id
	const [, setSearchParams] = useSearchParams()

	const [confirmMarkNotGoingOpen, setConfirmMarkNotGoingOpen] = useState(false)

	const checkInFormRef = useRef<HTMLFormElement | null>(null)
	const checkInFetcher = useFetcher<typeof CheckInAction>({
		key: `guest-${guest?.id}`,
	})

	const notGoingFormRef = useRef<HTMLFormElement | null>(null)
	const notGoingFetcher = useFetcher<typeof NotGoingAction>()

	const close = useCallback(
		function () {
			setSearchParams(prev => {
				prev.delete('guestId')
				return prev
			})
		},
		[setSearchParams],
	)

	function checkInSubmit() {
		if (
			!guest ||
			!eventId ||
			checkInFetcher.state !== 'idle' ||
			!checkInFormRef.current
		)
			return
		checkInFetcher.submit(checkInFormRef.current)
	}

	function notGoingSubmit() {
		if (
			!guest ||
			!eventId ||
			notGoingFetcher.state !== 'idle' ||
			!notGoingFormRef.current
		)
			return
		setConfirmMarkNotGoingOpen(false)
		notGoingFetcher.submit(notGoingFormRef.current)
	}

	useEffect(() => {
		if (
			notGoingFetcher.state === 'idle' &&
			notGoingFetcher.data?.status === 'success'
		) {
			close()
		}
	}, [close, notGoingFetcher])

	useEffect(() => {
		if (
			checkInFetcher.state === 'idle' &&
			checkInFetcher.data?.status === 'success'
		) {
			close()
		}
	}, [close, checkInFetcher])

	return (
		<Sheet
			open={Boolean(guest)}
			onOpenChange={open => {
				if (!open) {
					close()
				}
			}}
		>
			<SheetContent
				className="bg-white max-h-[80vh]"
				side={'bottom'}
				forceMount={true}
			>
				{guest ? (
					<>
						<SheetHeader className="flex items-center gap-x-2">
							<img
								src={guest.contact.image?.variants[0]?.url ?? placeholderImage}
								alt={`${guest.contact.firstName} ${guest.contact.lastName} profile`}
								className="w-[50px] h-auto aspect-square rounded-full border border-gray-500"
							/>
							<SheetTitle>{`${guest.contact.firstName} ${guest.contact.lastName}`}</SheetTitle>
						</SheetHeader>
						<div className="mt-4 max-w-[600px] mx-auto">
							<h3 className="text-sm font-thin">About this contact:</h3>
							<div className="flex flex-col gap-y-2 mt-2">
								<div className="flex items-center justify-between">
									<p>E-Mail</p>
									<a href={`mailto:${guest.contact.email}`}>
										{guest.contact.email}
									</a>
								</div>

								<div className="flex items-center justify-between">
									<p>Phone Number</p>
									<a href={`tel:${guest.contact.phone}`}>
										{guest.contact.phone}
									</a>
								</div>

								<div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:mx-auto mt-4">
									<checkInFetcher.Form
										ref={checkInFormRef}
										action="/api/guestlist/check-in"
										method="POST"
									>
										<AuthenticityTokenInput />
										<HoneypotInputs />
										<input name="guestId" value={guest.id} type="hidden" />
										<input name="eventId" value={eventId} type="hidden" />
										{!guest.checkedIn ? (
											<Button
												type="submit"
												variant="primary"
												disabled={checkInFetcher.state !== 'idle'}
												onClick={checkInSubmit}
												className="flex items-center gap-x-2"
											>
												<span>Check In{guest.checkedOut ? ' Again' : ''}</span>
												<UserCheck02Icon className="w-4 h-auto aspect-square" />
											</Button>
										) : (
											<Button
												type="submit"
												variant="primary"
												disabled={checkInFetcher.state !== 'idle'}
												onClick={checkInSubmit}
												className="flex items-center gap-x-2"
											>
												<span>Check Out</span>
												<Logout01Icon className="w-4 h-auto aspect-square" />
											</Button>
										)}
									</checkInFetcher.Form>
									{!guest.checkedIn && !guest.checkedOut ? (
										<>
											<Button
												type="button"
												variant="outline"
												className="border-red-500 !text-red-500"
												onClick={() => setConfirmMarkNotGoingOpen(true)}
											>
												Mark as not going
											</Button>
											<Dialog
												open={confirmMarkNotGoingOpen}
												onOpenChange={setConfirmMarkNotGoingOpen}
											>
												<DialogContent forceMount={true}>
													<DialogHeader>
														<DialogTitle>Are you sure?</DialogTitle>
														<DialogDescription>
															Marking guest as not going will remove them from
															this guest management list
														</DialogDescription>
														<div className="flex items-center gap-x-2 w-fit mx-auto mt-4">
															<notGoingFetcher.Form
																ref={notGoingFormRef}
																action="/api/guestlist/not-going"
																method="POST"
															>
																<AuthenticityTokenInput />
																<HoneypotInputs />
																<input
																	name="guestId"
																	value={guest.id}
																	type="hidden"
																/>
																<input
																	name="eventId"
																	value={eventId}
																	type="hidden"
																/>
																<Button
																	type="submit"
																	disabled={notGoingFetcher.state !== 'idle'}
																	variant="destructive"
																	onClick={notGoingSubmit}
																>
																	Confirm
																</Button>
																<Button
																	type="button"
																	variant={'outline'}
																	onClick={() =>
																		setConfirmMarkNotGoingOpen(false)
																	}
																>
																	Cancel
																</Button>
															</notGoingFetcher.Form>
														</div>
													</DialogHeader>
												</DialogContent>
											</Dialog>
										</>
									) : null}
								</div>
							</div>
						</div>
					</>
				) : null}
			</SheetContent>
		</Sheet>
	)
}
