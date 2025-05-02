export function StripeIcon(props: React.SVGProps<SVGSVGElement>) {
	return (
		<svg
			id="Layer_2"
			data-name="Layer 2"
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 500 500"
			{...props}
		>
			<defs>
				<style>
					{`
        .cls-1 {
					fill: #fff;
					fill-rule: evenodd;
				}

				.cls-2 {
					fill: #635bff;
				}
      `}
				</style>
			</defs>
			<g id="Layer_1-2" data-name="Layer 1">
				<rect className="cls-2" width="500" height="500" />
				<path
					className="cls-1"
					d="M228.2,187.81c0-13.18,10.82-18.25,28.73-18.25,25.69,0,58.13,7.77,83.82,21.63v-79.43c-28.05-11.15-55.77-15.55-83.82-15.55-68.61,0-114.24,35.83-114.24,95.65,0,93.29,128.44,78.41,128.44,118.64,0,15.55-13.52,20.62-32.45,20.62-28.05,0-63.88-11.49-92.27-27.04v80.44c31.43,13.52,63.2,19.27,92.27,19.27,70.3,0,118.64-34.81,118.64-95.31-.34-100.72-129.11-82.81-129.11-120.66h0Z"
				/>
			</g>
		</svg>
	)
}
