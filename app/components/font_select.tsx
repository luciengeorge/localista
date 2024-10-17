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
import {type Font} from '~/routes/events+/__event_config_form'
import {loadFontSourceFonts} from '~/utils/fonts'
import {cn} from '~/utils/misc'

interface Props {
	fontSelection: string
	onFontSelectionChange: (newValue: string) => void
	recommendedFonts?: Font[]
}

export default function FontSelect({
	fontSelection,
	onFontSelectionChange,
	recommendedFonts,
}: Props) {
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
				action: '/api/fonts/search',
				encType: 'multipart/form-data',
			})
			setCurrentQuery(query)
		},
		[fontFetcher, csrfToken],
	)
	useEffect(() => {
		const fonts = [
			...(recommendedFonts || []),
			...(fontFetcher.data?.results || []),
		]

		loadFontSourceFonts(fonts.map(font => font.name))
	}, [fontFetcher.data?.results, recommendedFonts])

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger className="w-[36px] h-auto aspect-square flex items-center justify-center rounded bg-white border border-secondary-200">
				<TextFontIcon />
			</PopoverTrigger>
			<PopoverContent className="right-0 w-[250px]" align="end">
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
									{fontFetcher.data?.results?.map(font => (
										<CommandItem
											key={font.name}
											value={`${font.name}#${font.style}`}
											onSelect={() =>
												onFontSelectionChange(`${font.name}#${font.style}`)
											}
										>
											<Tick02Icon
												className={cn(
													'mr-2 h-4 w-4',
													fontSelectionInfo.name === font.name
														? 'opacity-100'
														: 'opacity-0',
												)}
											/>
											<span
												style={{
													fontFamily: `'${font.name}', ${font.style}`,
												}}
											>
												{font.name}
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
									{![
										'default',
										...(recommendedFonts ?? []).map(
											font => `${font.name}#${font.style}`,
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
											<Tick02Icon className={cn('mr-2 h-4 w-4 opacity-100')} />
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
													key={font.name}
													value={`${font.name}#${font.style}`}
													onSelect={() =>
														onFontSelectionChange(`${font.name}#${font.style}`)
													}
												>
													<Tick02Icon
														className={cn(
															'mr-2 h-4 w-4',
															fontSelectionInfo.name === font.name
																? 'opacity-100'
																: 'opacity-0',
														)}
													/>
													<span
														style={{
															fontFamily: `'${font.name}', ${font.style}`,
															fontWeight: '400 !important',
														}}
													>
														{font.name}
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
