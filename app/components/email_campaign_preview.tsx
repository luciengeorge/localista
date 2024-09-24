import {EyeIcon, Mail02Icon, UserIcon} from '@hugeicons/react'
import {useLoaderData} from '@remix-run/react'
import {format, getTime} from 'date-fns'
import {
	type LoaderReturnType,
	type loader as campaignLoader,
} from '~/routes/events+/$id_+/campaign'
import {formatAddress} from '~/utils/event_address'
import {Mustache} from '~/utils/mustache'

export function EmailCampaignPreview({
	template,
	contact,
}: {
	template: LoaderReturnType['data']['event']['templates'][number]
	contact: LoaderReturnType['data']['event']['guests'][number]['contact']
}) {
	const {event, baseDomain} = useLoaderData<typeof campaignLoader>()
	const html = Mustache.render(template.body, {
		firstName: contact.firstName,
		lastName: contact.lastName,
		eventName: event.title,
		eventDescription: event.description,
		eventLocation: event.address
			? formatAddress(event.address)
			: 'No location provided',
		eventLink: `${baseDomain}/events/p/${event.id}`,
		eventStartDate: format(event.startDate, 'EEEE, MMMM d, yyyy'),
		eventEndDate: format(event.endDate, 'EEEE, MMMM d, yyyy'),
		eventStartTime: getTime(event.startDate),
		eventEndTime: getTime(event.endDate),
	})

	const to = `${contact.firstName} ${contact.lastName} <${contact.email}>`
	const previewText = template.previewText || 'No preview text available'

	return (
		<div className="space-y-4">
			<div className="bg-white p-3 rounded-lg flex flex-col gap-3">
				<div className="space-y-2">
					<div className="flex items-center space-x-2">
						<Mail02Icon className="h-5 w-5 text-gray-400" />
						<span className="font-semibold">Subject:</span>
						<span>{template.subject}</span>
					</div>
					<div className="flex items-center space-x-2">
						<UserIcon className="h-5 w-5 text-gray-400" />
						<span className="font-semibold">To:</span>
						<span>{to}</span>
					</div>
					<div className="flex items-center space-x-2">
						<EyeIcon className="h-5 w-5 text-gray-400" />
						<span className="font-semibold">Preview:</span>
						<span>{previewText}</span>
					</div>
				</div>
				<div dangerouslySetInnerHTML={{__html: html}} />
			</div>
		</div>
	)
}
