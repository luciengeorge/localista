import {UserEdit01Icon} from '@hugeicons/react'
import {type Guest} from '@prisma/client'
import {Await, Link} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {Suspense} from 'react'
import {type LoaderReturnType} from '~/routes/contacts+/$id+/route'
import {ContactForm} from '~/routes/contacts+/__contact_form'
import {serialize} from '~/routes/events+/$id+/guests'
import {type LoaderReturnType as LoaderReturnTypeGuest} from '~/routes/events+/$id+/guests+/$guestId+'
import {cn} from '~/utils/misc'
import {buttonVariants} from './ui/button'
import {
	ResponsiveSheetHeader,
	ResponsiveSheetTitle,
} from './ui/responsive-sheet'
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
	const [tab] = useQueryState('tab')
	const [query] = useQueryState('q')
	if (!contact) return null

	return (
		<>
			<ResponsiveSheetHeader className="px-0 flex flex-row items-center justify-between mt-3">
				<ResponsiveSheetTitle className="flex items-center gap-3">
					<div className="flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<UserEdit01Icon
							className="size-6 text-primary"
							aria-hidden="true"
						/>
					</div>
					<Suspense fallback={<Skeleton className="size-6" />}>
						<Await resolve={contact}>
							{contact =>
								contact
									? `Edit ${contact.firstName}${
											contact.firstName[contact.firstName.length - 1] === 's'
												? "'"
												: "s'"
										} info`
									: null
							}
						</Await>
					</Suspense>
				</ResponsiveSheetTitle>
				<Link
					to={`./..${serialize({tab, q: query})}`}
					prefetch="intent"
					preventScrollReset
					className={cn(buttonVariants({variant: 'default'}), '!mt-0')}
				>
					Back
				</Link>
			</ResponsiveSheetHeader>
			<ContactForm
				contact={contact}
				guestListFieldInfos={guestListFieldInfos}
			/>
		</>
	)
}
