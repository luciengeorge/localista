import {UserAdd01Icon} from '@hugeicons/react'
import {useLocation} from '@remix-run/react'
import {ContactForm} from '~/routes/contacts+/__contact_form'
import {type LoaderReturnType} from '~/routes/contacts+/new'
import {SheetHeader, SheetTitle} from './ui/sheet'

export function ContactNew({
	customFields,
}: {
	customFields: LoaderReturnType['customFields']
}) {
	const {pathname} = useLocation()

	return (
		<div className="w-full h-full">
			<div className="text-left w-full h-full flex flex-col">
				<div className="sm:flex sm:items-center">
					<div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-secondary-100 sm:mx-0">
						<UserAdd01Icon
							className="size-6 text-primary-600"
							aria-hidden="true"
						/>
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<SheetHeader>
							<SheetTitle>
								Add a {pathname.includes('guests') ? 'guest' : 'contact'}
							</SheetTitle>
						</SheetHeader>
					</div>
				</div>

				<ContactForm clientCustomFields={customFields} />
			</div>
		</div>
	)
}
