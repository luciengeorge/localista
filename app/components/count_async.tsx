import {Suspense} from 'react'
import {Await} from 'react-router'

function CountFrame({count}: {count?: number}) {
	return (
		<div className="flex min-w-5 items-center justify-center rounded bg-secondary-100 px-1 py-1 tabular-nums">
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
