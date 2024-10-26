import placeholderImage from '~/assets/images/avatar-instagram.webp'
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
				overlay={false}
				forceMount={true}
			>
				{guest ? (
					<>
						<SheetHeader className="flex items-center gap-x-2">
							<img
								src={guest.contact.image?.variants[0]?.url ?? placeholderImage}
								alt={`${guest.contact.firstName} ${guest.contact.lastName} profile`}
								className="w-[36px] h-auto aspect-square rounded-full border border-gray-500"
							/>
							<SheetTitle>{`${guest.contact.firstName} ${guest.contact.lastName}`}</SheetTitle>
						</SheetHeader>
						<div className="my-4">
							<h3>About this contact:</h3>
							<div className="flex flex-col gap-y-2">
								<div className="flex items-center justify-between">
									<p>E-Mail</p>
									<p>{guest.contact.email}</p>
								</div>

								<div className="flex items-center justify-between">
									<p>Phone Number</p>
									<p>{guest.contact.phone}</p>
								</div>
							</div>
						</div>
					</>
				) : null}
			</SheetContent>
		</Sheet>
	)
}
