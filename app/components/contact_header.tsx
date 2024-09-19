import {
	ArrowDownIcon,
	ArrowUpIcon,
	ChevronDownIcon,
	ChevronUpDownIcon,
	ChevronUpIcon,
	XMarkIcon,
} from '@heroicons/react/24/outline'
import {ViewOffIcon} from '@hugeicons/react'
import {type CustomFieldDataType} from '@prisma/client'
import {Link, useFetcher, useSearchParams} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useCallback, useState} from 'react'
import {
	TOGGLE_COLUMN_INTENT,
	type action as contactsAction,
} from '~/routes/contacts'
import {createPageLink} from '~/utils/misc'
import {ConfirmDeleteDialog} from './confirm_delete_dialog'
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
	customFieldId,
	customFieldDataType,
	selectedColumns,
	setSelectedColumns,
	sortingEnabled = true,
	hidingEnabled = true,
}: {
	column: string
	customFieldDataType?: CustomFieldDataType
	customFieldId?: string
	selectedColumns: string[]
	setSelectedColumns: React.Dispatch<React.SetStateAction<string[]>>
	sortingEnabled?: boolean
	hidingEnabled?: boolean
}) {
	const [searchParams] = useSearchParams()
	const sortBy = searchParams.get('sortBy') || 'firstName'
	const direction = searchParams.get('direction') || 'asc'
	const fetcher = useFetcher<typeof contactsAction>({key: TOGGLE_COLUMN_INTENT})
	const [open, setOpen] = useState(false)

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
						<ChevronUpIcon className="size-4" />
					) : sortBy === sorting && direction === 'desc' ? (
						<ChevronDownIcon className="size-4" />
					) : (
						<ChevronUpDownIcon className="size-4" />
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
									<ArrowUpIcon className="size-4" /> ASC
								</Link>
							</DropdownMenuItem>
							<DropdownMenuItem className="group" asChild>
								<Link
									to={`/contacts${createPageLink(searchParams, {sortBy: sorting, direction: 'desc'})}`}
									className="flex items-center gap-3 group-hover:text-primary w-full"
								>
									<ArrowDownIcon className="size-4" /> DESC
								</Link>
							</DropdownMenuItem>
							<DropdownMenuSeparator />
						</>
					) : null}
					{hidingEnabled ? (
						<DropdownMenuItem className="gap-3" onClick={handleOnClick}>
							<ViewOffIcon className="size-4" /> Hide
						</DropdownMenuItem>
					) : null}
					{customFieldId ? (
						<DropdownMenuItem className="gap-3" asChild>
							<Button
								type="submit"
								variant="ghost"
								onClick={() => setOpen(true)}
								className="!outline-0 !ring-0 w-full justify-start !border-0"
							>
								<XMarkIcon className="size-4" />
								<span>Delete</span>
							</Button>
						</DropdownMenuItem>
					) : null}
				</DropdownMenuContent>
			</DropdownMenu>
			{customFieldId ? (
				<ConfirmDeleteDialog
					open={open}
					setOpen={setOpen}
					resource="customField"
					id={customFieldId}
				/>
			) : null}
		</>
	)
}
