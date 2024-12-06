import {type EditableContact} from '~/routes/contacts+/__contact_form'
import {CustomField} from './custom_field'
import {Skeleton} from './ui/skeleton'

export function CustomContactPanelData({
	customField,
	contactId,
	loading = false,
}: {
	customField: EditableContact['client']['customFields'][number]
	contactId: string
	loading?: boolean
}) {
	return (
		<div className="sm:flex sm:px-6 sm:py-5 items-center" key={customField.id}>
			<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
				{customField.label}
			</dt>
			<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
				{loading ? (
					<Skeleton className="h-3 grow rounded-full" />
				) : (
					<div className="flex items-center md:justify-end gap-2">
						<CustomField customField={customField} contactId={contactId} />
					</div>
				)}
			</dd>
		</div>
	)
}
