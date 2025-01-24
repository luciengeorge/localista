import {UserEdit01Icon} from '@hugeicons/react'
import {type Guest} from '@prisma/client'
import {Await} from '@remix-run/react'
import {Suspense} from 'react'
import {type LoaderReturnType} from '~/routes/contacts+/$id+/route'
import {ContactForm} from '~/routes/contacts+/__contact_form'
import {type LoaderReturnType as LoaderReturnTypeGuest} from '~/routes/events+/$id+/guests+/$guestId+'
import {SheetHeader, SheetTitle} from './ui/sheet'
import {Skeleton} from './ui/skeleton'

export function ContactEdit({
	contact,
	guest,
	guestListFieldInfos = [],
}: {
	contact: LoaderReturnType['contact']
	guestListFieldInfos?: LoaderReturnTypeGuest['guestListFieldInfos']
	guest?: Pick<Guest, 'rating'>
}) {
	if (!contact) return null

	return (
		<div className="w-full h-full">
			<div className="text-left w-full h-full flex flex-col">
				<div className="flex items-center gap-3 mb-3">
					<div className="flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<UserEdit01Icon
							className="size-6 text-primary"
							aria-hidden="true"
						/>
					</div>
					<div className="text-center sm:ml-4 sm:mt-0 sm:text-left">
						<SheetHeader>
							<SheetTitle>
								<Suspense fallback={<Skeleton className="size-6" />}>
									<Await resolve={contact}>
										{contact =>
											contact
												? `Edit ${contact.firstName}${
														contact.firstName[contact.firstName.length - 1] ===
														's'
															? "'"
															: "s'"
													} info`
												: null
										}
									</Await>
								</Suspense>
							</SheetTitle>
						</SheetHeader>
					</div>
				</div>

				<ContactForm
					contact={contact}
					guestListFieldInfos={guestListFieldInfos}
					guest={guest}
				/>
			</div>
		</div>
	)
}
