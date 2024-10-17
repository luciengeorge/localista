import {TextFontIcon, Tick02Icon} from '@hugeicons/react'
import {useFetcher} from '@remix-run/react'
import {useCallback, useEffect, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from '~/components/ui/command'
import {Popover, PopoverContent, PopoverTrigger} from '~/components/ui/popover'
import {type action as fontAction} from '~/routes/api+/fonts+/search'
import {loadFontFromCDN} from '~/utils/fonts'
import {cn} from '~/utils/misc'

interface Props {
	value: string
	onValueChange: (newValue: string) => void
	recommendedFonts?: string[]
}

export default function FontSelect({
	value,
	onValueChange,
	recommendedFonts,
}: Props) {
	const fontFetcher = useFetcher<typeof fontAction>()
	const csrfToken = useAuthenticityToken()

	const [open, setOpen] = useState<boolean>(false)
	const [currentQuery, setCurrentQuery] = useState<string>('')

	const onFontSearchChange = useCallback(
		(query: string) => {
			const formData = new FormData()
			formData.append('query', query)
			formData.append('csrf', csrfToken)
			fontFetcher.submit(formData, {
				method: 'POST',
				action: '/api/fonts/search',
				encType: 'multipart/form-data',
			})
			setCurrentQuery(query)
		},
		[fontFetcher, csrfToken],
	)
	useEffect(() => {
		console.log('updating fonts')
		const fonts = [
			...(recommendedFonts || []),
			...(fontFetcher.data?.results || []),
		]

		console.log(fonts)

		if (fonts.length > 0) {
			fonts.forEach(font => loadFontFromCDN(font))
		}
	}, [fontFetcher.data?.results, recommendedFonts])

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger className="w-[36px] h-auto aspect-square flex items-center justify-center rounded bg-white border border-secondary-200">
				<TextFontIcon />
			</PopoverTrigger>
			<PopoverContent className="right-0 w-[250px]" align="end">
				<Command shouldFilter={false} value={value}>
					<CommandInput
						placeholder="Search for a font"
						onValueChange={onFontSearchChange}
					/>
					<CommandList className="w-full">
						{!fontFetcher.data?.results ? (
							<CommandEmpty>No results found.</CommandEmpty>
						) : (
							''
						)}
						<CommandGroup>
							{currentQuery && fontFetcher.data?.results ? (
								<>
									{fontFetcher.data?.results?.map(result => (
										<CommandItem
											key={result}
											value={result}
											onSelect={() => onValueChange(result)}
										>
											<Tick02Icon
												className={cn(
													'mr-2 h-4 w-4',
													value === result ? 'opacity-100' : 'opacity-0',
												)}
											/>
											<span style={{fontFamily: `'${result}', sans-serif`}}>
												{result}
											</span>
										</CommandItem>
									))}
									{fontFetcher.data?.extra > 0 ? (
										<p className="w-full py-3 px-2 text-black/40 text-center font-semibold border-2 border-black/20 rounded mb-2">
											+ {fontFetcher.data?.extra} more
										</p>
									) : (
										''
									)}
								</>
							) : (
								<>
									{!['default', ...(recommendedFonts ?? [])].includes(value) ? (
										<CommandItem
											key={value}
											value={value}
											onSelect={() => onValueChange(value)}
										>
											<Tick02Icon className={cn('mr-2 h-4 w-4 opacity-100')} />
											<span style={{fontFamily: `'${value}', sans-serif`}}>
												{value}
											</span>
										</CommandItem>
									) : (
										''
									)}
									{recommendedFonts ? (
										<>
											<p className="w-full p-2 py-1 text-gray-400 text-center font-semibold border border-gray-400 rounded my-2">
												Recommended
											</p>
											{recommendedFonts.map(font => (
												<CommandItem
													key={font}
													value={font}
													onSelect={() => onValueChange(font)}
												>
													<Tick02Icon
														className={cn(
															'mr-2 h-4 w-4',
															value === font ? 'opacity-100' : 'opacity-0',
														)}
													/>
													<span style={{fontFamily: `'${font}', sans-serif`}}>
														{font}
													</span>
												</CommandItem>
											))}
										</>
									) : null}
								</>
							)}
						</CommandGroup>
					</CommandList>
				</Command>
			</PopoverContent>
		</Popover>
	)
}
