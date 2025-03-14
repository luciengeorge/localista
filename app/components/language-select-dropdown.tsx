import ReactCountryFlag from 'react-country-flag'
import {convertLangToCountryCode} from '~/utils/language'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

interface LanguageSelectDropdownProps {
	countryCodes: string[]
	code: string
	onCodeChange?: (value: string) => void
	className?: string
}

export function LanguageSelectDropdown({
	countryCodes,
	code,
	onCodeChange,
	className,
}: LanguageSelectDropdownProps) {
	const countryCode = convertLangToCountryCode(code)

	return (
		<Select value={code} onValueChange={onCodeChange}>
			<SelectTrigger className={className}>
				<SelectValue className="w-fit">
					{countryCode ? (
						<ReactCountryFlag countryCode={countryCode} svg />
					) : (
						code
					)}
				</SelectValue>
			</SelectTrigger>
			<SelectContent className="!w-[60px] !min-w-0 !p-0">
				{countryCodes.map(codeOption => {
					const optionCountryCode = convertLangToCountryCode(codeOption)
					return (
						<SelectItem
							key={codeOption}
							value={codeOption}
							className="!w-[60px]"
						>
							{optionCountryCode ? (
								<ReactCountryFlag countryCode={optionCountryCode} svg />
							) : (
								codeOption
							)}
						</SelectItem>
					)
				})}
			</SelectContent>
		</Select>
	)
}
