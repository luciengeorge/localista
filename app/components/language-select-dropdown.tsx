import {convertLangToCountryCode} from '@/utils/misc/language'
import ReactCountryFlagComponent from 'react-country-flag'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

import {Tooltip, TooltipContent, TooltipTrigger} from '@/components/ui/tooltip'
interface LanguageSelectDropdownProps {
	countryCodes: string[]
	code: string
	onCodeChange?: (value: string) => void
	className?: string
	tooltipText?: string
}

export function LanguageSelectDropdown({
	countryCodes,
	code,
	onCodeChange,
	className,
	tooltipText,
}: LanguageSelectDropdownProps) {
	const countryCode = convertLangToCountryCode(code)

	return (
		<Select value={code} onValueChange={onCodeChange}>
			<Tooltip>
				<TooltipTrigger asChild>
					<SelectTrigger className={className}>
						<SelectValue className="w-fit">
							{countryCode ? (
								<ReactCountryFlagComponent countryCode={countryCode} svg />
							) : (
								code
							)}
						</SelectValue>
					</SelectTrigger>
				</TooltipTrigger>
				<TooltipContent hidden={!tooltipText}>{tooltipText}</TooltipContent>
			</Tooltip>
			<SelectContent className="min-w-0 p-2" viewportClassName="p-0 min-w-0">
				{countryCodes.map(codeOption => {
					const optionCountryCode = convertLangToCountryCode(codeOption)
					return (
						<SelectItem
							key={codeOption}
							value={codeOption}
							className="!m-0 !w-[50px] !min-w-0 p-2 data-[state=checked]:bg-primary-200 [&>span]:w-full"
							indicator={false}
						>
							<div className="flex w-full min-w-0 items-center justify-between">
								{optionCountryCode ? (
									<>
										<ReactCountryFlagComponent
											countryCode={optionCountryCode}
											className="!m-0"
											svg
										/>
										{codeOption.toUpperCase()}
									</>
								) : (
									codeOption.toUpperCase()
								)}
							</div>
						</SelectItem>
					)
				})}
			</SelectContent>
		</Select>
	)
}
