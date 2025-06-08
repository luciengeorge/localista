import {
	type ContactCustomField,
	type CustomField as CustomFieldModel,
} from '@prisma/client'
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
			className="flex w-full flex-col px-2 py-2 sm:flex-row sm:items-center sm:px-6 sm:py-5"
			key={customField.id}
		>
			<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
				{customField.label}
			</dt>
			<dd className="mt-1 flex w-full items-center text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 sm:justify-end">
				{loading ? (
					<Skeleton className="h-3 grow rounded-full" />
				) : (
					<div className="flex items-center gap-2 sm:justify-end">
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
