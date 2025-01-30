import {type SubmitFunction, useFetcher} from '@remix-run/react'
import {useCallback, useEffect, useRef} from 'react'

export function useAsyncFetcher<T>(args: {key?: string} = {}) {
	const fetcher = useFetcher<T>(args)
	type ReturnDataType = typeof fetcher.data
	const resolveRef = useRef<(value?: ReturnDataType) => void>(() => false)
	const promiseRef = useRef<Promise<ReturnDataType>>()

	if (!promiseRef.current) {
		promiseRef.current = new Promise<ReturnDataType>(resolve => {
			resolveRef.current = resolve
		})
	}

	const resetResolver = useCallback(() => {
		promiseRef.current = new Promise<ReturnDataType>(resolve => {
			resolveRef.current = resolve
		})
	}, [])

	const submit = useCallback(
		async (...args: Parameters<SubmitFunction>) => {
			fetcher.submit(...args)
			return promiseRef.current as Promise<ReturnDataType>
		},
		[fetcher, promiseRef],
	)

	const load = useCallback(
		async (href: string) => {
			fetcher.load(href)
			return promiseRef.current as Promise<ReturnDataType>
		},
		[fetcher],
	)

	useEffect(() => {
		if (fetcher.data && fetcher.state === 'idle') {
			resolveRef.current(fetcher.data)
			resetResolver()
		}
	}, [fetcher, resetResolver])

	return {...fetcher, submit, load}
}
