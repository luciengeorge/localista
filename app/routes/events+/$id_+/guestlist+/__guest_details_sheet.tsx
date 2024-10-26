import {Logout01Icon, UserCheck02Icon} from '@hugeicons/react'
import {useState} from 'react'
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
import {type GuestType} from '.'

export function GuestDetailsSheet({
	guest,
	close,
}: {
	guest: GuestType | null
	close: () => void
}) {
	const [confirmMarkNotGoingOpen, setConfirmMarkNotGoingOpen] = useState(false)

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
									{!guest.checkedIn ? (
										<>
											<Button
												type="button"
												variant="primary"
												className="flex items-center gap-x-2"
											>
												<span>Check In</span>
												<UserCheck02Icon className="w-[16px] h-auto aspect-square" />
											</Button>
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
												<DialogContent>
													<DialogHeader>
														<DialogTitle>Are you sure?</DialogTitle>
														<DialogDescription>
															Marking guest as not going will remove them from
															this guest management list
														</DialogDescription>
														<Button type="button" variant={'destructive'}>
															Confirm
														</Button>
														<Button
															type="button"
															variant={'outline'}
															onClick={() => setConfirmMarkNotGoingOpen(false)}
														>
															Cancel
														</Button>
													</DialogHeader>
												</DialogContent>
											</Dialog>
										</>
									) : !guest.checkedOut ? (
										<Button
											type="button"
											variant="primary"
											className="flex items-center gap-x-2"
											onClick={() => false}
										>
											<span>Check Out</span>
											<Logout01Icon className="w-[16px] h-auto aspect-square" />
										</Button>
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
