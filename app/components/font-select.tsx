import TickMarkIcon from "@/components/icons/tick-mark-icon";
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
import {TextFontIcon} from '@hugeicons/react'
import {type FontInfo} from '@prisma/client'
import {useCallback, useEffect, useState} from 'react'
import {useFetcher} from 'react-router'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import {Button} from './ui/button'

export default function FontSelect({
	fontSelection,
	rounded = false,
	onFontSelectionChange,
	recommendedFonts,
}: {
	fontSelection: string
	rounded?: boolean
	onFontSelectionChange: (newValue: string) => void
	recommendedFonts?: FontInfo[]
}) {
	const fontFetcher = useFetcher<typeof fontAction>()
	const csrfToken = useAuthenticityToken()

	const [open, setOpen] = useState<boolean>(false)
	const [currentQuery, setCurrentQuery] = useState<string>('')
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

	const selectedFont =
		fontSelection !== 'default'
			? {
					family: fontSelection.split('#')[0]!,
					category: fontSelection.split('#')[1]!,
				}
			: null

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				{rounded ? (
					<Button
						type="button"
						variant="default"
						size="icon-xl"
						className="relative bg-accent rounded-full"
					>
						<span className="sr-only">Select Font</span>
						<TextFontIcon className="absolute left-1/2 top-1/2 -translate-y-1/2 -translate-x-1/2 text-border size-3/4 z-10" />

						<span
							className="relative text-inherit !text-xxs z-20"
							style={
								selectedFont
									? {
											fontFamily: `${selectedFont.family}, ${selectedFont.category}`,
										}
									: {}
							}
						>
							{selectedFont ? selectedFont.family : 'Default'}
						</span>
					</Button>
				) : (
					<Button variant="default" className="relative w-full bg-accent">
						<TextFontIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-5" />
						<span className="sr-only">Select Font</span>
						{selectedFont ? (
							<span
								className="text-inherit"
								style={{
									fontFamily: `${selectedFont.family}, ${selectedFont.category}`,
								}}
							>
								{selectedFont.family}
							</span>
						) : (
							'Default'
						)}
					</Button>
				)}
			</PopoverTrigger>
			<PopoverContent>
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
												onFontSelectionChange(`${font.family}#${font.category}`)
											}
										>
											<TickMarkIcon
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
											<TickMarkIcon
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
													<TickMarkIcon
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
	)
}
