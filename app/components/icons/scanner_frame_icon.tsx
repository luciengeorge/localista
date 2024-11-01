export const ScannerFrameIcon = (props: React.SVGProps<SVGSVGElement>) => {
	return (
		<svg
			width="100%"
			height="100%"
			viewBox="0 0 520 521"
			fill="none"
			xmlns="http://www.w3.org/2000/svg"
			className={props.className}
		>
			<mask
				id="mask0"
				style={{maskType: 'alpha'}}
				maskUnits="userSpaceOnUse"
				x="0"
				y="0"
				width="520"
				height="521"
			>
				<rect x="0.5" y="0.5" width="137" height="131" fill="#D25100" />
				<rect x="374.5" y="0.5" width="145" height="131" fill="#D25100" />
				<rect x="374.5" y="387.5" width="145" height="133" fill="#D25100" />
				<rect x="0.5" y="386.5" width="137" height="134" fill="#D25100" />
			</mask>
			<g mask="url(#mask0)">
				<path
					d="M9.5 132C9.5 13.2 9.50003 9.99999 138.5 10H375C487.4 10 510 10 510 132V386.5C510 493.7 510 511.5 375 511.5H138.5C12.5 511.5 9.49943 511.5 9.5 386.5C9.50057 261.5 9.5 250.8 9.5 132Z"
					stroke="#D25100"
					className="stroke-inherit"
					strokeWidth="19"
				/>
			</g>
		</svg>
	)
}
