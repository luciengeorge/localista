import {UserEdit01Icon} from '@hugeicons/react'
import {Await, Link, useNavigation} from '@remix-run/react'
import {useQueryState} from 'nuqs'
import {Suspense} from 'react'
import {type LoaderReturnType} from '~/routes/contacts+/$id+/route'
import {ContactForm} from '~/routes/contacts+/__contact_form'
import {serialize} from '~/routes/events+/$id+/guests'
import {type LoaderReturnType as LoaderReturnTypeGuest} from '~/routes/events+/$id+/guests+/$guestId+'
import {cn} from '~/utils/misc'
import {Button, buttonVariants} from './ui/button'
import {
	ResponsiveSheetHeader,
	ResponsiveSheetTitle,
} from './ui/responsive-sheet'
import {ScrollArea} from './ui/scroll-area'
import {Skeleton} from './ui/skeleton'

export function ContactEdit({
	contact,
	customFields,
	guestListFieldInfos = [],
	client,
}: {
	client: LoaderReturnTypeGuest['client']
	contact: LoaderReturnType['contact']
	customFields: LoaderReturnTypeGuest['customFields']
	guestListFieldInfos?: LoaderReturnTypeGuest['guestListFieldInfos']
}) {
	const [tab] = useQueryState('tab')
	const [query] = useQueryState('q')
	const navigation = useNavigation()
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
				{navigation.state === 'idle' ? (
					<Link
						to={`./..${serialize({tab, q: query})}`}
						prefetch="intent"
						preventScrollReset
						className={cn(buttonVariants({variant: 'default'}), '!mt-0')}
					>
						Back
					</Link>
				) : (
					<Button className="!mt-0" variant="default" disabled>
						Back
					</Button>
				)}
			</ResponsiveSheetHeader>
			<ScrollArea>
				<ContactForm
					client={client}
					contact={contact}
					clientCustomFields={customFields}
					guestListFieldInfos={guestListFieldInfos}
				/>
			</ScrollArea>
		</>
	)
}
