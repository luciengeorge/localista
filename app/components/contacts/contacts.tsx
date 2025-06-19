import {type ContactSchema} from '@/utils/contacts/schemas'
import {cn} from '@/utils/misc/misc'
import {FilterHorizontalIcon, ViewIcon, ViewOffIcon} from '@hugeicons/react'
import {type CustomField} from '@prisma/client'
import {capitalCase} from 'change-case'
import {useState} from 'react'
import {type LoaderReturnType} from '~/app/routes/contacts+/route'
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
	selectedContactIds,
	setSelectedContactIds,
}: {
	selectedContactIds: string[]
	setSelectedContactIds: React.Dispatch<React.SetStateAction<string[]>>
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
	const [customFieldDialogOpen, setCustomFieldDialogOpen] = useState(false)

	return (
		<>
			<div className="my-2 justify-between gap-10 space-y-3 lg:flex lg:items-center lg:space-y-0">
				<div className="flex grow flex-col items-start gap-3 lg:flex-row lg:items-center">
					<div className="w-full shrink-0 grow lg:w-auto lg:max-w-md xl:max-w-lg">
						<SearchForm />
					</div>

					<ContactsBulkActions
						selectedContactIds={selectedContactIds}
						actions={actions}
					/>
				</div>
				<div className="mt-4 flex shrink-0 justify-end gap-3 lg:mt-0">
					<DropdownMenu>
						<DropdownMenuTrigger
							className={cn(
								buttonVariants({variant: 'default'}),
								'hidden gap-3 md:flex',
							)}
						>
							<FilterHorizontalIcon className="size-4" aria-hidden="true" />
							View
						</DropdownMenuTrigger>

						<DropdownMenuContent align="end" className="h-96 max-w-xs">
							<div>
								<DropdownMenuLabel>Toggle column visibility</DropdownMenuLabel>
								<p className="px-2 text-xs">
									Control which columns appear in your CRM
								</p>
								<DropdownMenuSeparator />
							</div>
							<ScrollArea className="grow">
								{columns.map(column => (
									<DropdownMenuItem
										asChild
										key={column}
										className="flex w-full items-center gap-3 gap-x-3"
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
		<div className="flex grow flex-col items-center justify-center gap-10">
			{children}
		</div>
	)
}
