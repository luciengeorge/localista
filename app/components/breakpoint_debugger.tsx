interface BreakpointDebuggerProps {
	breakpoint: string
}

export function BreakpointDebugger({breakpoint}: BreakpointDebuggerProps) {
	return (
		<div className="fixed z-[100] bottom-2 right-2 size-8 text-white bg-secondary-800 rounded-full flex items-center justify-center text-xs uppercase">
			{breakpoint}
		</div>
	)
}
