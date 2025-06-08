interface BreakpointDebuggerProps {
	breakpoint: string
}

export function BreakpointDebugger({breakpoint}: BreakpointDebuggerProps) {
	return (
		<div className="fixed bottom-2 right-2 z-[100] flex size-8 items-center justify-center rounded-full bg-secondary-800 text-xs uppercase text-white">
			{breakpoint}
		</div>
	)
}
