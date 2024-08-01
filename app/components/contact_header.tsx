import {
	ArrowDownIcon,
	ArrowUpIcon,
	ChevronDownIcon,
	ChevronUpDownIcon,
	ChevronUpIcon,
	EyeSlashIcon,
} from '@heroicons/react/24/outline'
import {Link, useFetcher, useSearchParams} from '@remix-run/react'
import {capitalCase} from 'change-case'
import {useCallback} from 'react'
import {type action as contactsAction} from '~/routes/contacts'
import {createPageLink} from '~/utils/misc'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from './ui/dropdown-menu'

export function ContactHeader({
	column,
	selectedColumns,
	setSelectedColumns,
}: {
	column: string
	selectedColumns: string[]
	setSelectedColumns: React.Dispatch<React.SetStateAction<string[]>>
}) {
	const [searchParams] = useSearchParams()
	const sortBy = searchParams.get('sortBy') || 'firstName'
	const direction = searchParams.get('direction') || 'asc'
	const fetcher = useFetcher<typeof contactsAction>()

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
		})
	}, [column, fetcher, selectedColumns, setSelectedColumns])

	if (['tags', 'phoneNumber', 'description'].includes(column)) {
		return capitalCase(column)
	}

	return (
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
				<DropdownMenuItem className="gap-3" onClick={handleOnClick}>
					<EyeSlashIcon className="size-4" /> Hide
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	)
}
