import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from '@/components/ui/command'
import {Popover, PopoverContent, PopoverTrigger} from '@/components/ui/popover'
import {type action as fontAction} from '@/routes/api+/fonts+/searchMany'
import {updateTemporaryFontStyleTags} from '@/utils/misc/fonts'
import {cn} from '@/utils/misc/misc'
import {TextFontIcon, Tick02Icon} from '@hugeicons/react'
import {useCallback, useEffect, useRef, useState} from 'react'
import {useFetcher} from 'react-router'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {type FontInfo} from '~/prisma/client'

export default function FontSelect({
	fontSelection,
	onFontSelectionChange,
	recommendedFonts,
}: {
	fontSelection: string
	onFontSelectionChange: (newValue: string) => void
	recommendedFonts?: FontInfo[]
}) {
	const fontFetcher = useFetcher<typeof fontAction>()
	const csrfToken = useAuthenticityToken()

	const [open, setOpen] = useState<boolean>(false)
	const [currentQuery, setCurrentQuery] = useState<string>('')
	const container = useRef<HTMLDivElement>(null)
	const fontSelectionInfo = {
		name: fontSelection.split('#')[0],
		style: fontSelection.split('#')[1],
	}

	const onFontSearchChange = useCallback(
		(query: string) => {
			const formData = new FormData()
			formData.append('query', query)
			formData.append('csrf', csrfToken)
			fontFetcher.submit(formData, {
				method: 'POST',
				action: '/api/fonts/searchMany',
				encType: 'multipart/form-data',
			})
			setCurrentQuery(query)
		},
		[fontFetcher, csrfToken],
	)
	useEffect(() => {
		if (fontFetcher.data) {
			const fonts = [
				...(recommendedFonts || []),
				...(fontFetcher.data.results.slice(0, 5) || []),
			]
			updateTemporaryFontStyleTags(fonts)
		}
	}, [open, fontFetcher.data, recommendedFonts])

	const [fontsInitiallyLoaded, setFontsInitiallyLoaded] = useState(false)

	useEffect(() => {
		if (!fontsInitiallyLoaded) {
			updateTemporaryFontStyleTags(recommendedFonts || [])
			setFontsInitiallyLoaded(true)
		}
	}, [recommendedFonts, fontsInitiallyLoaded])

	return (
		<div ref={container}>
			<Popover open={open} onOpenChange={setOpen}>
				<PopoverTrigger className="w-[36px] h-auto aspect-square flex items-center justify-center rounded bg-white border border-secondary-200">
					<TextFontIcon />
				</PopoverTrigger>
				<PopoverContent
					className="right-0 w-[250px]"
					align="end"
					container={container.current}
				>
					<Command shouldFilter={false} value={fontSelection}>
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
										{fontFetcher.data?.results?.slice(0, 5).map(font => (
											<CommandItem
												key={font.family}
												value={`${font.family}#${font.category}`}
												onSelect={() =>
													onFontSelectionChange(
														`${font.family}#${font.category}`,
													)
												}
											>
												<Tick02Icon
													className={cn(
														'mr-2 h-4 w-4',
														fontSelectionInfo.name === font.family
															? 'opacity-100'
															: 'opacity-0',
													)}
												/>
												<span
													style={{
														fontFamily: `'${font.family}', ${font.category}`,
													}}
												>
													{font.family}
												</span>
											</CommandItem>
										))}
										{fontFetcher.data?.results?.length - 5 > 0 ? (
											<p className="w-full py-3 px-2 text-black/40 text-center font-semibold border-2 border-black/20 rounded mb-2">
												+ {fontFetcher.data?.results?.length - 5} more
											</p>
										) : (
											''
										)}
									</>
								) : (
									<>
										{![
											'default',
											...(recommendedFonts ?? []).map(
												font => `${font.family}#${font.category}`,
											),
										].includes(fontSelection) ? (
											<CommandItem
												key={fontSelectionInfo.name}
												value={`${fontSelectionInfo.name}#${fontSelectionInfo.style}`}
												onSelect={() =>
													onFontSelectionChange(
														`${fontSelectionInfo.name}#${fontSelectionInfo.style}`,
													)
												}
											>
												<Tick02Icon
													className={cn('mr-2 h-4 w-4 opacity-100')}
												/>
												<span
													style={{
														fontFamily: `'${fontSelectionInfo.name}', ${fontSelectionInfo.style}`,
													}}
												>
													{fontSelectionInfo.name}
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
														key={font.family}
														value={`${font.family}#${font.category}`}
														onSelect={() =>
															onFontSelectionChange(
																`${font.family}#${font.category}`,
															)
														}
													>
														<Tick02Icon
															className={cn(
																'mr-2 h-4 w-4',
																fontSelectionInfo.name === font.family
																	? 'opacity-100'
																	: 'opacity-0',
															)}
														/>
														<span
															style={{
																fontFamily: `'${font.family}', ${font.category}`,
																fontWeight: '400 !important',
															}}
														>
															{font.family}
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
		</div>
	)
}
