import {
	type ContactCustomField,
	type CustomField as CustomFieldModel,
} from '~/prisma/client'
import {CustomField} from './custom_field'
import {Skeleton} from './ui/skeleton'

export function CustomContactPanelData({
	customField,
	contactId,
	contactCustomFields,
	loading = false,
}: {
	customField: Pick<
		CustomFieldModel,
		'id' | 'name' | 'defaultData' | 'datatype' | 'label'
	>
	contactCustomFields: Pick<
		ContactCustomField,
		'id' | 'data' | 'contactId' | 'customFieldId'
	>[]
	contactId: string
	loading?: boolean
}) {
	return (
		<div
			className="flex flex-col sm:flex-row w-full px-2 sm:px-6 py-2 sm:py-5  sm:items-center"
			key={customField.id}
		>
			<dt className="text-sm sm:w-40 sm:flex-shrink-0 lg:w-48 font-medium text-gray-500">
				{customField.label}
			</dt>
			<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full flex items-center sm:justify-end">
				{loading ? (
					<Skeleton className="h-3 grow rounded-full" />
				) : (
					<div className="flex items-center sm:justify-end gap-2">
						<CustomField
							customField={customField}
							contactCustomFields={contactCustomFields}
							contactId={contactId}
						/>
					</div>
				)}
			</dd>
		</div>
	)
}
