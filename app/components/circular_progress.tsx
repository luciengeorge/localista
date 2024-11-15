import {motion} from 'framer-motion'

export function CircularProgress({duration = 3}) {
	const circleCircumference = 2 * Math.PI * 12

	return (
		<svg className="size-8 -rotate-90">
			<circle
				cx="16"
				cy="16"
				r="12"
				stroke="currentColor"
				strokeWidth="2"
				fill="none"
				className="opacity-30"
			/>

			<motion.circle
				cx="16"
				cy="16"
				r="12"
				stroke="currentColor"
				strokeWidth="2"
				fill="none"
				initial={{
					strokeDasharray: circleCircumference,
					strokeDashoffset: circleCircumference,
				}}
				animate={{strokeDashoffset: 0}}
				transition={{duration, ease: 'linear'}}
			/>
		</svg>
	)
}
