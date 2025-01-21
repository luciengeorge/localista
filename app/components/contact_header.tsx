import {
	ArrowDown01Icon,
	ArrowUp01Icon,
	Cancel01Icon,
	Edit01Icon,
	UnfoldMoreIcon,
	ViewOffIcon,
} from '@hugeicons/react'
import {type CustomField} from '@prisma/client'
import {Link, useFetcher, useSearchParams} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useCallback, useState} from 'react'
import {
	TOGGLE_COLUMN_INTENT,
	type action as contactsAction,
} from '~/routes/contacts'
import {createPageLink} from '~/utils/misc'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
import {RenameCustomFieldDialog} from './rename_custom_field_dialog'
import {Button} from './ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from './ui/dropdown-menu'

export function ContactHeader({
	column,
	customField,
	selectedColumns,
	setSelectedColumns,
	sortingEnabled = true,
	hidingEnabled = true,
}: {
	column: string
	customField?: Pick<CustomField, 'id' | 'label'>
	selectedColumns: string[]
	setSelectedColumns: React.Dispatch<React.SetStateAction<string[]>>
	sortingEnabled?: boolean
	hidingEnabled?: boolean
}) {
	const [searchParams] = useSearchParams()
	const sortBy = searchParams.get('sortBy') || 'firstName'
	const direction = searchParams.get('direction') || 'asc'
	const fetcher = useFetcher<typeof contactsAction>({key: TOGGLE_COLUMN_INTENT})
	const [openDelete, setOpenDelete] = useState(false)
	const [openRename, setOpenRename] = useState(false)

	const handleOnClick = useCallback(() => {
		setSelectedColumns(prev => {
			if (prev.includes(column)) {
				const index = prev.indexOf(column)
				prev.splice(index, 1)
			} else {
				prev.push(column)
			}
			return prev
		})

		fetcher.submit(
			{columns: selectedColumns, intent: TOGGLE_COLUMN_INTENT},
			{
				method: 'POST',
				encType: 'application/json',
				action: '/contacts',
			},
		)
	}, [column, fetcher, selectedColumns, setSelectedColumns])

	const sorting =
		column === 'channel' ? 'preferredCommunicationChannel' : column

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger className="flex items-center gap-3 !outline-0 !ring-0">
					{capitalCase(column)}
					{sortBy === sorting && direction === 'asc' ? (
						<ArrowUp01Icon className="size-4" />
					) : sortBy === sorting && direction === 'desc' ? (
						<ArrowDown01Icon className="size-4" />
					) : (
						<UnfoldMoreIcon className="size-4" />
					)}
				</DropdownMenuTrigger>
				<DropdownMenuContent>
					{sortingEnabled ? (
						<>
							<DropdownMenuItem className="group" asChild>
								<Link
									to={`/contacts${createPageLink(searchParams, {sortBy: sorting, direction: 'asc'})}`}
									className="flex items-center gap-3 group-hover:text-primary w-full"
								>
									<ArrowUp01Icon className="size-4" /> Asc
								</Link>
							</DropdownMenuItem>
							<DropdownMenuItem className="group" asChild>
								<Link
									to={`/contacts${createPageLink(searchParams, {sortBy: sorting, direction: 'desc'})}`}
									className="flex items-center gap-3 group-hover:text-primary w-full"
								>
									<ArrowDown01Icon className="size-4" /> Desc
								</Link>
							</DropdownMenuItem>
							<DropdownMenuSeparator />
						</>
					) : null}
					{hidingEnabled ? (
						<DropdownMenuItem
							className="gap-3 font-heading"
							onClick={handleOnClick}
						>
							<ViewOffIcon className="size-4" /> Hide
						</DropdownMenuItem>
					) : null}
					{customField?.id ? (
						<>
							<DropdownMenuItem className="gap-3" asChild>
								<Button
									type="submit"
									variant="ghost"
									onClick={() => setOpenRename(true)}
									className="!outline-0 !ring-0 w-full justify-start !border-0"
								>
									<Edit01Icon className="size-4" />
									<span>Rename</span>
								</Button>
							</DropdownMenuItem>
							<DropdownMenuItem className="gap-3" asChild>
								<Button
									type="submit"
									variant="ghost"
									onClick={() => setOpenDelete(true)}
									className="!outline-0 text-destructive hover:!text-destructive/90 !ring-0 w-full justify-start !border-0"
								>
									<Cancel01Icon className="size-4" />
									<span>Delete</span>
								</Button>
							</DropdownMenuItem>
						</>
					) : null}
				</DropdownMenuContent>
			</DropdownMenu>
			{customField?.id ? (
				<>
					<RenameCustomFieldDialog
						open={openRename}
						setOpen={setOpenRename}
						customField={customField}
					/>
					<ConfirmDeleteDialog
						open={openDelete}
						setOpen={setOpenDelete}
						resource="customField"
						id={customField.id}
					/>
				</>
			) : null}
		</>
	)
}
