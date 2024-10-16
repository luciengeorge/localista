import {TextFontIcon, Tick02Icon} from '@hugeicons/react'
import {useFetcher} from '@remix-run/react'
import {useCallback, useState} from 'react'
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
		},
		[fontFetcher, csrfToken],
	)

	const [open, setOpen] = useState<boolean>(false)
	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger className="w-[36px] h-auto aspect-square flex items-center justify-center rounded bg-white border border-secondary-200">
				<TextFontIcon />
			</PopoverTrigger>
			<PopoverContent className="right-0 w-[250px]" align="end">
				<Command shouldFilter={false}>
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
							{fontFetcher.data?.results ? (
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
											{result}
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
									{recommendedFonts ? (
										<>
											<p className="w-full py-3 px-2 text-secondary-200 text-center font-semibold border border-secondary-200 rounded mb-2">
												Or choose from our recommended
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
													{font}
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
