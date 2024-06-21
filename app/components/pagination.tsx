import {ChevronLeftIcon, ChevronRightIcon} from '@heroicons/react/24/solid'
import {Form, useSearchParams} from '@remix-run/react'
import {Button} from './button.tsx'

interface PaginationProps {
	pages: number
}

export function Pagination({pages}: PaginationProps) {
	const [searchParams] = useSearchParams()
	const pageParams = searchParams.get('page') ?? '1'
	const searchQuery = searchParams.get('q')
	const page = parseInt(pageParams, 10)

	return (
		<div className="flex items-center justify-end gap-3 py-3">
			<Form method="GET">
				<input type="hidden" name="page" value={page - 1} />
				{searchQuery ? (
					<input type="hidden" name="q" value={searchQuery} />
				) : null}
				<Button type="submit" size="sm" disabled={page === 1 || page > pages}>
					<ChevronLeftIcon className="w-4 h-4" />
					<span className="sr-only">Previous page</span>
				</Button>
			</Form>
			<p>
				{page} of {pages}
			</p>
			<Form method="GET">
				<input type="hidden" name="page" value={page + 1} />
				{searchQuery ? (
					<input type="hidden" name="q" value={searchQuery} />
				) : null}
				<Button
					type="submit"
					size="sm"
					disabled={page === pages || page > pages}
				>
					<ChevronRightIcon className="w-4 h-4" />
					<span className="sr-only">Next page</span>
				</Button>
			</Form>
		</div>
	)
}
