import {cn} from '~/utils/misc'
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
	return (
		<Select value={code} onValueChange={onCodeChange}>
			<SelectTrigger className={cn('w-[50px]', className)}>
				<SelectValue placeholder="Select">
					{code ? (
						<img
							src={`https://flagcdn.com/w20/${code.toLowerCase()}.png`}
							width="20"
							height="15"
							alt={`${code} flag`}
							className="mr-2"
						/>
					) : null}
				</SelectValue>
			</SelectTrigger>
			<SelectContent>
				{countryCodes.map(codeOption => (
					<SelectItem key={codeOption} value={codeOption}>
						<div className="flex items-center">
							<img
								src={`https://flagcdn.com/w20/${codeOption.toLowerCase()}.png`}
								width="20"
								height="15"
								alt={`${codeOption} flag`}
								className="mr-2"
							/>
							{codeOption}
						</div>
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	)
}
