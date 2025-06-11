import {Suspense} from 'react'
import {Await} from 'react-router'
import {cn} from '../utils/misc/misc'

function CountFrame({count}: {count?: number}) {
	return (
		<div
			className={cn(
				'tabular-nums',
				count && count !== 0 ? 'text-muted-foreground' : 'text-muted',
			)}
		>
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
