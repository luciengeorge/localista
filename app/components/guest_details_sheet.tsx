import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {Logout01Icon, UserCheck02Icon} from '@hugeicons/react'
import {useNavigation, useParams, useSubmit} from '@remix-run/react'
import {useEffect, useRef, useState} from 'react'
import placeholderImage from '~/assets/images/avatar-instagram.webp'
import {Form} from '~/components/forms'
import {Button} from '~/components/ui/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '~/components/ui/dialog'
import {Input} from '~/components/ui/input'
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
} from '~/components/ui/sheet'
import {CheckInRequestSchema} from '../routes/api+/guestlist+/check-in'
import {type GuestType} from '../routes/events+/$id_+/guestlist+/route'

export function GuestDetailsSheet({
	guest,
	close,
}: {
	guest: GuestType | null
	close: () => void
}) {
	const params = useParams()
	const eventId = params.id
	const [submitting, setSubmitting] = useState(false)
	const markNotGoingFormRef = useRef<HTMLFormElement | null>(null)
	const [confirmMarkNotGoingOpen, setConfirmMarkNotGoingOpen] = useState(false)
	const submit = useSubmit()

	const navigation = useNavigation()

	const [checkInForm, checkInFields] = useForm({
		id: 'check-in-form',
		constraint: getZodConstraint(CheckInRequestSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: CheckInRequestSchema})
		},
	})

	const [notGoingForm, notGoingFields] = useForm({
		id: 'mark-not-going-form',
		constraint: getZodConstraint(CheckInRequestSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: CheckInRequestSchema})
		},
	})

	function submitMarkNotGoing() {
		submit(markNotGoingFormRef.current)
		setConfirmMarkNotGoingOpen(false)
	}

	useEffect(() => {
		if (submitting && navigation.state === 'loading') {
			setSubmitting(false)
			close()
		} else if (navigation.state === 'submitting') {
			setSubmitting(true)
		}
	}, [submitting, close, navigation])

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
									<Form
										method="POST"
										action={`/api/guestlist/check-in`}
										{...getFormProps(checkInForm)}
										className="flex flex-col h-full max-h-[90svh]"
									>
										<Input
											{...getInputProps(checkInFields.guestId, {
												type: 'hidden',
											})}
											value={guest.id}
										/>
										<Input
											{...getInputProps(checkInFields.eventId, {
												type: 'hidden',
											})}
											value={eventId}
										/>
										{!guest.checkedIn ? (
											<Button
												type="submit"
												variant="primary"
												disabled={submitting}
												className="flex items-center gap-x-2"
											>
												<span>Check In{guest.checkedOut ? ' Again' : ''}</span>
												<UserCheck02Icon className="w-4 h-auto aspect-square" />
											</Button>
										) : (
											<Button
												type="submit"
												variant="primary"
												disabled={submitting}
												className="flex items-center gap-x-2"
											>
												<span>Check Out</span>
												<Logout01Icon className="w-4 h-auto aspect-square" />
											</Button>
										)}
									</Form>
									{!guest.checkedIn && !guest.checkedOut ? (
										<Form
											ref={markNotGoingFormRef}
											method="POST"
											action={`/api/guestlist/not-going`}
											{...getFormProps(notGoingForm)}
											className="flex flex-col h-full max-h-[90svh]"
										>
											<Input
												{...getInputProps(notGoingFields.guestId, {
													type: 'hidden',
												})}
												value={guest.id}
											/>
											<Input
												{...getInputProps(notGoingFields.eventId, {
													type: 'hidden',
												})}
												value={eventId}
											/>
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
															<Button
																type="submit"
																disabled={submitting}
																variant="destructive"
																onClick={submitMarkNotGoing}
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
														</div>
													</DialogHeader>
												</DialogContent>
											</Dialog>
										</Form>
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
