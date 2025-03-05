import {Await} from '@remix-run/react'
import {Suspense} from 'react'

function CountFrame({count}: {count?: number}) {
	return (
		<div className="bg-secondary-100 min-w-5 px-1 py-1 rounded tabular-nums flex items-center justify-center">
			{count ?? '--'}
		</div>
	)
}

export function CountAsync({promise}: {promise: Promise<number> | null}) {
	if (!promise) return null

	return (
		<Suspense fallback={<CountFrame />}>
			<Await resolve={promise}>
				{(count: number) => <CountFrame count={count} />}
			</Await>
		</Suspense>
	)
}
