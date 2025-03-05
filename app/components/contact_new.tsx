import {UserAdd01Icon} from '@hugeicons/react'
import {useLocation, useSearchParams} from '@remix-run/react'
import {ContactForm} from '~/routes/contacts+/__contact_form'
import {type LoaderReturnType} from '~/routes/contacts+/new'
import {
	ResponsiveSheetHeader,
	ResponsiveSheetTitle,
} from './ui/responsive-sheet'
import {ScrollArea} from './ui/scroll-area'

export function ContactNew({
	customFields,
	client,
}: {
	customFields: LoaderReturnType['customFields']
	client: LoaderReturnType['client']
}) {
	const {pathname} = useLocation()
	const [searchParams] = useSearchParams()

	const enrichmentPrefilledData = {
		firstName: searchParams.get('firstName') || '',
		lastName: searchParams.get('lastName') || '',
		companyName: searchParams.get('companyName') || '',
		companyPosition: searchParams.get('companyPosition') || '',
		imageUrl: searchParams.get('imageUrl') || '',
	}

	const prefilledDataAvailable = Object.values(enrichmentPrefilledData).some(
		value => value,
	)

	return (
		<>
			<ResponsiveSheetHeader className="px-0 flex items-center gap-3">
				<div className="flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
					<UserAdd01Icon className="size-6 text-primary" aria-hidden="true" />
				</div>
				<ResponsiveSheetTitle>
					{prefilledDataAvailable
						? 'Complete guest profile'
						: `Add a ${pathname.includes('guests') ? 'guest' : 'contact'}`}
				</ResponsiveSheetTitle>
			</ResponsiveSheetHeader>
			<ScrollArea className="h-0 grow">
				<ContactForm
					client={client}
					clientCustomFields={customFields}
					enrichmentPrefilledData={
						prefilledDataAvailable ? enrichmentPrefilledData : undefined
					}
				/>
			</ScrollArea>
		</>
	)
}
