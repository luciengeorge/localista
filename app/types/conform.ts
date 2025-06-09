export type InputControlType = {
	value: string | undefined
	change: React.Dispatch<React.SetStateAction<string | undefined>>
	focus: () => void
	blur: () => void
}
