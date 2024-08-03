import {
	ArrowDownIcon,
	ArrowUpIcon,
	ChevronDownIcon,
	ChevronUpDownIcon,
	ChevronUpIcon,
	EyeSlashIcon,
	XMarkIcon,
} from '@heroicons/react/24/outline'
import {CustomFieldDataType} from '@prisma/client'
import {Link, useFetcher, useSearchParams} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useCallback, useState} from 'react'
import {FETCHER_KEY, type action as contactsAction} from '~/routes/contacts'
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
}: {
	column: string
	customFieldDataType?: CustomFieldDataType
	customFieldId?: string

	selectedColumns: string[]
	setSelectedColumns: React.Dispatch<React.SetStateAction<string[]>>
}) {
	const [searchParams] = useSearchParams()
	const sortBy = searchParams.get('sortBy') || 'firstName'
	const direction = searchParams.get('direction') || 'asc'
	const fetcher = useFetcher<typeof contactsAction>({key: FETCHER_KEY})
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

		fetcher.submit(selectedColumns, {
			method: 'POST',
			encType: 'application/json',
			action: '/contacts',
		})
	}, [column, fetcher, selectedColumns, setSelectedColumns])

	if (
		['tags', 'phoneNumber', 'description'].includes(column) ||
		customFieldDataType === CustomFieldDataType.SELECT ||
		customFieldDataType === CustomFieldDataType.MONEY ||
		customFieldDataType === CustomFieldDataType.PHONE
	) {
		return capitalCase(column)
	}

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger className="flex items-center gap-3 !outline-0 !ring-0">
					{capitalCase(column)}
					{sortBy === column && direction === 'asc' ? (
						<ChevronUpIcon className="size-4" />
					) : sortBy === column && direction === 'desc' ? (
						<ChevronDownIcon className="size-4" />
					) : (
						<ChevronUpDownIcon className="size-4" />
					)}
				</DropdownMenuTrigger>
				<DropdownMenuContent>
					{!customFieldId ? (
						<>
							<DropdownMenuItem className="group" asChild>
								<Link
									to={`/contacts${createPageLink(searchParams, {sortBy: column, direction: 'asc'})}`}
									className="flex items-center gap-3 group-hover:text-primary w-full"
								>
									<ArrowUpIcon className="size-4" /> ASC
								</Link>
							</DropdownMenuItem>
							<DropdownMenuItem className="group" asChild>
								<Link
									to={`/contacts${createPageLink(searchParams, {sortBy: column, direction: 'desc'})}`}
									className="flex items-center gap-3 group-hover:text-primary w-full"
								>
									<ArrowDownIcon className="size-4" /> DESC
								</Link>
							</DropdownMenuItem>
							<DropdownMenuSeparator />
						</>
					) : null}
					<DropdownMenuItem className="gap-3" onClick={handleOnClick}>
						<EyeSlashIcon className="size-4" /> Hide
					</DropdownMenuItem>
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
