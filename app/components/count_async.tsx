import {Await} from '@remix-run/react'
import {Suspense} from 'react'
import {Skeleton} from './ui/skeleton'

export function CountAsync({promise}: {promise: Promise<number> | null}) {
	if (!promise) return null

	return (
		<Suspense fallback={<Skeleton className="w-4 h-6" />}>
			<Await resolve={promise}>
				{(count: number) => (
					<div className="bg-secondary-100 min-w-5 px-1 py-1 rounded tabular-nums flex items-center justify-center">
						{count}
					</div>
				)}
			</Await>
		</Suspense>
	)
}
