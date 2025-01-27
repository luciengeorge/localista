import {useSearchParams} from '@remix-run/react'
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

	const createPaginationLink = (
		cursor: string | undefined,
		direction: 'prev' | 'next',
	) => {
		const newSearchParams = new URLSearchParams(currentSearchParams)
		if (cursor) {
			newSearchParams.set('cursor', cursor)
			newSearchParams.set('direction', direction)
		} else {
			newSearchParams.delete('cursor')
			newSearchParams.delete('direction')
		}
		return `.?${newSearchParams.toString()}`
	}

	return (
		<ShadcnPagination className="mx-0 justify-end">
			<PaginationContent>
				{previousCursor ? (
					<PaginationItem>
						<PaginationPrevious
							to={createPaginationLink(previousCursor, 'prev')}
						/>
					</PaginationItem>
				) : null}
				{nextCursor ? (
					<PaginationItem>
						<PaginationNext to={createPaginationLink(nextCursor, 'next')} />
					</PaginationItem>
				) : null}
			</PaginationContent>
		</ShadcnPagination>
	)
}
