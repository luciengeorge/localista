import {type LoaderReturnType} from '@/routes/contacts'
import {type ContactSchema} from '@/utils/contacts/schemas'
import {cn} from '@/utils/misc/misc'
import {FilterHorizontalIcon, ViewIcon, ViewOffIcon} from '@hugeicons/react'
import {capitalCase} from 'change-case'
import {useState} from 'react'
import {type CustomField} from '~/prisma/client'
import {CustomFieldFormDialog} from '../custom-field-form-dialog'
import {type PaginationProps} from '../pagination'
import {SearchForm} from '../search-form'
import {buttonVariants} from '../ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import {ScrollArea} from '../ui/scroll-area'
import {VisibilityForm} from '../visibility-form'
import {ContactsTable} from './contacts-table'
import {ContactsBulkActions} from './contacts_bulk_actions'

export const CONTACT_IDS_KEY = 'ids[]'

export type Action =
	| {type: 'link'; to: string; text: string; id: string}
	| {
			type: 'button'
			text: string
			id: string
			onClick?: React.MouseEventHandler<HTMLButtonElement>
	  }

export function Contacts({
	visibleColumns,
	hiddenColumns,
	columns,
	contacts,
	pagination,
	visibleCustomFields,
	children,
	actions = [],
}: {
	visibleColumns: Array<keyof typeof ContactSchema.shape>
	hiddenColumns: Array<string>
	columns: Array<string>
	contacts: LoaderReturnType['contacts']
	pagination: PaginationProps
	visibleCustomFields: Array<
		Pick<CustomField, 'id' | 'name' | 'label' | 'datatype' | 'defaultData'>
	>
	children?: React.ReactNode
	actions: Action[]
}) {
	const [selectedContactIds, setSelectedContactIds] = useState<string[]>([])
	const [customFieldDialogOpen, setCustomFieldDialogOpen] = useState(false)

	return (
		<>
			<div className="lg:flex lg:items-center justify-between my-2 gap-10 space-y-3 lg:space-y-0">
				<div className="flex flex-col lg:flex-row items-start lg:items-center grow gap-3">
					<div className="lg:max-w-md xl:max-w-lg w-full lg:w-auto grow shrink-0">
						<SearchForm />
					</div>

					<ContactsBulkActions
						selectedContactIds={selectedContactIds}
						actions={actions}
					/>
				</div>
				<div className="mt-4 lg:mt-0 flex gap-3 shrink-0 justify-end">
					<DropdownMenu>
						<DropdownMenuTrigger
							className={cn(
								buttonVariants({variant: 'default'}),
								'gap-3 hidden md:flex',
							)}
						>
							<FilterHorizontalIcon className="size-4" aria-hidden="true" />
							View
						</DropdownMenuTrigger>

						<DropdownMenuContent align="end" className="max-w-xs">
							<DropdownMenuLabel>Toggle column visibility</DropdownMenuLabel>
							<p className="text-xs px-2">
								Control which columns appear in your CRM
							</p>
							<DropdownMenuSeparator />
							<ScrollArea className="max-h-96 overflow-y-auto">
								{columns.map(column => (
									<DropdownMenuItem
										asChild
										key={column}
										className="flex items-center gap-x-3 w-full gap-3"
									>
										<VisibilityForm column={column}>
											{hiddenColumns.includes(column) ? (
												<ViewOffIcon className="size-4" />
											) : (
												<ViewIcon className="size-4 text-primary" />
											)}
											{capitalCase(column)}
										</VisibilityForm>
									</DropdownMenuItem>
								))}
							</ScrollArea>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
			</div>
			<ContactsTable
				visibleColumns={visibleColumns}
				contacts={contacts}
				pagination={pagination}
				visibleCustomFields={visibleCustomFields}
				setCustomFieldDialogOpen={setCustomFieldDialogOpen}
				selectedContactIds={selectedContactIds}
				setSelectedContactIds={setSelectedContactIds}
			>
				{children}
			</ContactsTable>

			<CustomFieldFormDialog
				open={customFieldDialogOpen}
				setOpen={setCustomFieldDialogOpen}
			/>
		</>
	)
}

export function EmptyState({children}: {children: React.ReactNode}) {
	return (
		<div className="grow flex flex-col items-center justify-center gap-10">
			{children}
		</div>
	)
}
