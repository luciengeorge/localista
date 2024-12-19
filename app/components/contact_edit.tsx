import {UserEdit01Icon} from '@hugeicons/react'
import {Await} from '@remix-run/react'
import {Suspense} from 'react'
import {ContactForm} from '~/routes/contacts+/__contact_form'
import {type LoaderReturnType} from '~/routes/contacts+/index'
import {SheetHeader, SheetTitle} from './ui/sheet'
import {Skeleton} from './ui/skeleton'

export function ContactEdit({contact}: {contact: LoaderReturnType['contact']}) {
	if (!contact) return null
	return (
		<div className="w-full h-full flex flex-col">
			<div className="text-left w-full h-full flex flex-col">
				<div className="sm:flex sm:items-center">
					<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-secondary-100 sm:mx-0">
						<UserEdit01Icon
							className="size-6 text-primary-600"
							aria-hidden="true"
						/>
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<SheetHeader>
							<SheetTitle>
								<Suspense fallback={<Skeleton className="size-6" />}>
									<Await resolve={contact}>
										{contact =>
											contact
												? `Edit ${contact.firstName} ${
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

				<div className="mt-2 grow overflow-y-auto">
					<Suspense
						fallback={
							<div className="grid grid-cols-1 md:grid-cols-2 gap-10">
								<Skeleton className="w-full h-9 rounded-md" />
								<Skeleton className="w-full h-9 rounded-md" />
								<Skeleton className="w-full h-9 rounded-md" />
								<Skeleton className="w-full h-9 rounded-md" />
								<Skeleton className="w-full h-9 rounded-md" />
								<Skeleton className="w-full h-9 rounded-md" />
								<Skeleton className="w-full col-span-2 h--[60px] rounded-md" />
							</div>
						}
					>
						<Await resolve={contact}>
							{contact => (contact ? <ContactForm contact={contact} /> : null)}
						</Await>
					</Suspense>
				</div>
			</div>
		</div>
	)
}
