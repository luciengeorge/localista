import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '~/components/ui/select'
import {Tooltip, TooltipContent, TooltipTrigger} from '../../../../ui/tooltip'

interface ServiceSelectDropdownProps {
	services: string[]
	service: string
	onServiceChange?: (value: string) => void
	className?: string
}

export function ServiceSelectDropdown({
	services,
	service,
	onServiceChange,
	className,
}: ServiceSelectDropdownProps) {
	return (
		<Select value={service} onValueChange={onServiceChange}>
			<Tooltip>
				<TooltipTrigger asChild>
					<SelectTrigger className={className}>
						<SelectValue placeholder="Select">{service}</SelectValue>
					</SelectTrigger>
				</TooltipTrigger>
				<TooltipContent>Select service for transcription</TooltipContent>
			</Tooltip>
			<SelectContent>
				{services.map(serviceOption => (
					<SelectItem key={serviceOption} value={serviceOption}>
						{serviceOption.toUpperCase()}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	)
}
