import {UserAdd01Icon} from '@hugeicons/react'
import {useLocation} from '@remix-run/react'
import {ContactForm} from '~/routes/contacts+/__contact_form'
import {type LoaderReturnType} from '~/routes/contacts+/new'
import {type LoaderReturnType as LoaderReturnTypeGuest} from '~/routes/events+/$id+/guests+/new'
import {SheetHeader, SheetTitle} from './ui/sheet'

export function ContactNew({
	customFields,
	guestListFieldInfos = [],
}: {
	customFields: LoaderReturnType['customFields']
	guestListFieldInfos?: LoaderReturnTypeGuest['guestListFieldInfos']
}) {
	const {pathname} = useLocation()

	return (
		<div className="w-full h-full">
			<div className="text-left w-full h-full flex flex-col">
				<div className="sm:flex sm:items-center">
					<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<UserAdd01Icon className="size-6 text-primary" aria-hidden="true" />
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<SheetHeader>
							<SheetTitle>
								Add a {pathname.includes('guests') ? 'guest' : 'contact'}
							</SheetTitle>
						</SheetHeader>
					</div>
				</div>

				<ContactForm
					clientCustomFields={customFields}
					guestListFieldInfos={guestListFieldInfos}
				/>
			</div>
		</div>
	)
}
