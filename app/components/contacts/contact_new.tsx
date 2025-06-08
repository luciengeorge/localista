import {ContactForm} from '@/routes/contacts+/__contact_form'
import {type LoaderReturnType as ContactLoaderReturnType} from '@/routes/contacts+/new'
import {type LoaderReturnType as GuestLoaderReturnType} from '@/routes/events+/$id+/guests+/new'
import {UserAdd01Icon} from '@hugeicons/react'
import {useLocation} from 'react-router'
import {
	ResponsiveSheetHeader,
	ResponsiveSheetTitle,
} from '../ui/responsive-sheet'

export function ContactNew({
	customFields,
	guestListFieldInfos,
}: {
	customFields: ContactLoaderReturnType['customFields']
	guestListFieldInfos?: GuestLoaderReturnType['guestListFieldInfos']
}) {
	const {pathname} = useLocation()

	return (
		<>
			<ResponsiveSheetHeader className="flex items-center gap-3 px-0">
				<div className="flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
					<UserAdd01Icon className="size-6 text-primary" aria-hidden="true" />
				</div>
				<ResponsiveSheetTitle>
					Add a {pathname.includes('guests') ? 'guest' : 'contact'}
				</ResponsiveSheetTitle>
			</ResponsiveSheetHeader>

			<ContactForm
				clientCustomFields={customFields}
				guestListFieldInfos={guestListFieldInfos}
			/>
		</>
	)
}
