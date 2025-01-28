import {useNavigation, useSearchParams} from '@remix-run/react'
import {
	PaginationContent,
	PaginationItem,
	PaginationNext,
	PaginationPrevious,
	Pagination as ShadcnPagination,
} from './ui/pagination'

export interface PaginationProps {
	nextCursor?: string | null
	previousCursor?: string | null
}

export function Pagination({nextCursor, previousCursor}: PaginationProps) {
	const [searchParams] = useSearchParams()
	const currentSearchParams = new URLSearchParams(searchParams)
	const navigation = useNavigation()

	const isLoading = navigation.state !== 'idle'

	const createPaginationLink = (
		cursor: string | undefined,
		direction: 'prev' | 'next',
	) => {
		const newSearchParams = new URLSearchParams(currentSearchParams)
		if (cursor) {
			newSearchParams.set('cursor', cursor)
			newSearchParams.set('pageDirection', direction)
		} else {
			newSearchParams.delete('cursor')
			newSearchParams.delete('pageDirection')
		}
		return `.?${newSearchParams.toString()}`
	}

	return (
		<ShadcnPagination className="mx-0 justify-end">
			<PaginationContent>
				{previousCursor && !isLoading ? (
					<PaginationItem>
						<PaginationPrevious
							to={createPaginationLink(previousCursor, 'prev')}
						/>
					</PaginationItem>
				) : null}
				{nextCursor && !isLoading ? (
					<PaginationItem>
						<PaginationNext to={createPaginationLink(nextCursor, 'next')} />
					</PaginationItem>
				) : null}
			</PaginationContent>
		</ShadcnPagination>
	)
}
