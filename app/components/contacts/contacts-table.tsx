import {type ContactSchema} from '@/utils/contacts/schemas'
import {cn, computeNewIds, isEmpty} from '@/utils/misc/misc'
import {CustomFieldDataType, type CustomField} from '@prisma/client'
import diff from 'arr-diff'
import {useQueryState} from 'nuqs'
import {useEffect, useRef, useState} from 'react'
import {type LoaderReturnType} from '~/app/routes/contacts+/route'
import PlusSignIcon from '../icons/plus-sign-icon'
import {Pagination, type PaginationProps} from '../pagination'
import {Button} from '../ui/button'
import {Table, TableBody, TableHead, TableHeader, TableRow} from '../ui/table'
import {ContactHeader} from './contact-header'
import {ContactRow} from './contact-row'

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
	contacts,
	pagination,
	visibleCustomFields,
	setCustomFieldDialogOpen,
	selectedContactIds,
	setSelectedContactIds,
	children,
}: {
	visibleColumns: Array<keyof typeof ContactSchema.shape>
	contacts: LoaderReturnType['contacts']
	pagination: PaginationProps
	visibleCustomFields: Array<
		Pick<CustomField, 'id' | 'name' | 'label' | 'datatype' | 'defaultData'>
	>
	setCustomFieldDialogOpen: React.Dispatch<React.SetStateAction<boolean>>
	selectedContactIds: string[]
	setSelectedContactIds: React.Dispatch<React.SetStateAction<string[]>>
	children?: React.ReactNode
}) {
	const [indeterminate, setIndeterminate] = useState(false)
	const [checked, setChecked] = useState(false)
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
		<div className="relative mt-8 flex flex-col">
			<div className="flow-root">
				<div className="table-wrapper inline-block min-w-full align-middle">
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
										className="absolute left-4 top-1/2 -mt-2 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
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
											customField={customField}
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
										<span className="">Add Column</span>{' '}
										<PlusSignIcon className="size-5" />
									</Button>
								</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{contacts.map(contact => (
								<ContactRow
									key={contact.id}
									contact={contact}
									visibleColumns={visibleColumns}
									visibleCustomFields={visibleCustomFields}
									selectedContactIds={selectedContactIds}
									setSelectedContactIds={setSelectedContactIds}
									query={query}
								/>
							))}
						</TableBody>
					</Table>
				</div>
			</div>
			<div className="flex w-full items-center justify-between py-8">
				<span className="shrink-0">
					{selectedContactIds.length > 0
						? `${selectedContactIds.length} contact${selectedContactIds.length === 1 ? '' : 's'} selected`
						: null}
				</span>
				<Pagination
					nextCursor={pagination.nextCursor}
					previousCursor={pagination.previousCursor}
				/>
			</div>
		</div>
	)
}

export function EmptyState({children}: {children: React.ReactNode}) {
	return (
		<div className="flex grow flex-col items-center justify-center gap-10">
			{children}
		</div>
	)
}
