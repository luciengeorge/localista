import {useSearchParams} from '@remix-run/react'
import {createPageLink, getPages} from '~/utils/misc'
import {
	PaginationContent,
	PaginationEllipsis,
	PaginationItem,
	PaginationLink,
	PaginationNext,
	PaginationPrevious,
	Pagination as ShadcnPagination,
} from './ui/pagination'

interface PaginationProps {
	pagination: {
		currentPage: number
		totalPages: number
	}
	base: string
}

export function Pagination({pagination, base}: PaginationProps) {
	const [searchParams] = useSearchParams()
	const pages = getPages(pagination.totalPages, pagination.currentPage)

	return (
		<ShadcnPagination className="mx-0 justify-end">
			<PaginationContent>
				<PaginationItem>
					<PaginationPrevious
						to={
							pagination.currentPage > 1
								? `${base}${createPageLink(searchParams, {page: (pagination.currentPage - 1).toString()})}`
								: `${base}${createPageLink(searchParams, {page: '1'})}`
						}
					/>
				</PaginationItem>
				{pages.map(page =>
					typeof page.page === 'number' ? (
						<PaginationItem key={page.id}>
							<PaginationLink
								isActive={pagination.currentPage === page.page}
								to={`${base}${createPageLink(searchParams, {page: page.page.toString()})}`}
							>
								{page.page}
							</PaginationLink>
						</PaginationItem>
					) : (
						<PaginationItem key={page.id}>
							<PaginationEllipsis />
						</PaginationItem>
					),
				)}
				<PaginationItem>
					<PaginationNext
						to={
							pagination.currentPage < pagination.totalPages
								? `${base}${createPageLink(searchParams, {page: (pagination.currentPage + 1).toString()})}`
								: `${base}${createPageLink(searchParams, {page: pagination.totalPages.toString()})}`
						}
					/>
				</PaginationItem>
			</PaginationContent>
		</ShadcnPagination>
	)
}
