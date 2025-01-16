import {AddCircleIcon} from '@hugeicons/react'
import {CustomFieldDataType, type CustomField} from '@prisma/client'
import diff from 'arr-diff'
import {useQueryState} from 'nuqs'
import {useEffect, useRef, useState} from 'react'
import {type LoaderReturnType} from '~/routes/contacts'
import {cn, computeNewIds, isEmpty} from '~/utils/misc'
import {ContactHeader} from './contact_header'
import {ContactRow} from './contact_row'
import {Pagination} from './pagination'
import {Button} from './ui/button'
import {Table, TableBody, TableHead, TableHeader, TableRow} from './ui/table'

export const CONTACT_IDS_KEY = 'ids[]'

export type Action =
	| {type: 'link'; to: string; text: string; id: string}
	| {
			type: 'button'
			text: string
			id: string
			onClick?: React.MouseEventHandler<HTMLButtonElement>
	  }

export function ContactsTable({
	visibleColumns,
	hiddenColumns,
	contacts,
	pagination,
	visibleCustomFields,
	setCustomFieldDialogOpen,
	selectedContactIds,
	setSelectedContactIds,
	children,
}: {
	visibleColumns: Array<string>
	hiddenColumns: Array<string>
	contacts: Awaited<LoaderReturnType['contacts']>
	pagination: {
		totalPages: number
		currentPage: number
	}
	visibleCustomFields: Array<
		Pick<CustomField, 'id' | 'name' | 'label' | 'datatype'>
	>
	setCustomFieldDialogOpen: React.Dispatch<React.SetStateAction<boolean>>
	selectedContactIds: string[]
	setSelectedContactIds: React.Dispatch<React.SetStateAction<string[]>>
	children?: React.ReactNode
}) {
	const [indeterminate, setIndeterminate] = useState(false)
	const [checked, setChecked] = useState(false)
	const [selectedColumns, setSelectedColumns] = useState(hiddenColumns)
	const [query] = useQueryState('q')
	const checkbox = useRef<HTMLInputElement>(null)
	const contactIds = contacts.map(contact => contact.id)

	function toggleAll() {
		const newIds = computeNewIds({
			checked,
			indeterminate,
			selectedIds: selectedContactIds,
			ids: contactIds,
		})
		setSelectedContactIds(newIds)

		setChecked(!checked && !indeterminate)
		setIndeterminate(false)
	}

	useEffect(() => {
		if (!checkbox.current) return

		const isIndeterminate =
			selectedContactIds.length > 0 &&
			selectedContactIds.length < contacts.length
		setChecked(diff(contactIds, [...selectedContactIds])?.length === 0)
		setIndeterminate(isIndeterminate)
		checkbox.current.indeterminate = isIndeterminate
	}, [contactIds, contacts, contacts.length, selectedContactIds])

	if (isEmpty(contacts)) {
		return children
	}

	return (
		<div className="mt-8 relative flex flex-col">
			<div className="flow-root">
				<div className="inline-block min-w-full align-middle table-wrapper">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="th" scope="col">
									<label htmlFor="bulk-select" className="sr-only">
										Select all
									</label>
									<input
										id="bulk-select"
										type="checkbox"
										className="absolute left-4 top-1/2 -mt-2 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-600"
										ref={checkbox}
										checked={checked}
										onChange={toggleAll}
									/>
								</TableHead>
								<TableHead className="th" scope="col">
									<span className="sr-only">Photo</span>
								</TableHead>
								{visibleColumns.map(column => (
									<TableHead
										className={cn('th', {
											'min-w-64': column === 'tags',
										})}
										key={column}
										scope="col"
									>
										<ContactHeader
											column={column}
											selectedColumns={selectedColumns}
											setSelectedColumns={setSelectedColumns}
											sortingEnabled={
												!['tags', 'phoneNumber', 'description'].includes(column)
											}
										/>
									</TableHead>
								))}
								{visibleCustomFields.map(customField => (
									<TableHead key={customField.id} scope="col" className="th">
										<ContactHeader
											column={customField.name}
											customFieldDataType={customField.datatype}
											selectedColumns={selectedColumns}
											setSelectedColumns={setSelectedColumns}
											customFieldId={customField.id}
											key={customField.id}
											sortingEnabled={
												customField.datatype !== CustomFieldDataType.SELECT &&
												customField.datatype !== CustomFieldDataType.MONEY &&
												customField.datatype !== CustomFieldDataType.PHONE
											}
										/>
									</TableHead>
								))}
								<TableHead className="th" scope="col">
									<Button
										variant="link"
										className="px-0"
										onClick={() => setCustomFieldDialogOpen(true)}
									>
										<span className="">Add column</span>{' '}
										<AddCircleIcon className="size-5" />
									</Button>
								</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{contacts.map(contact => (
								<ContactRow
									key={contact.id}
									contact={contact}
									page={pagination.currentPage}
									visibleColumns={visibleColumns}
									selectedContactIds={selectedContactIds}
									setSelectedContactIds={setSelectedContactIds}
									query={query}
								/>
							))}
						</TableBody>
					</Table>
				</div>
			</div>
			<div className="flex items-center justify-between w-full py-8">
				<span className="shrink-0">
					{selectedContactIds.length > 0
						? `${selectedContactIds.length} contact${selectedContactIds.length === 1 ? '' : 's'} selected`
						: null}
				</span>
				<Pagination pagination={pagination} base="/contacts" />
			</div>
		</div>
	)
}

export function EmptyState({children}: {children: React.ReactNode}) {
	return (
		<div className="grow flex flex-col items-center justify-center gap-10">
			{children}
		</div>
	)
}
