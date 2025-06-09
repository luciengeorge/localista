import {cn} from '@/utils/misc/misc'
import {
	AnimatePresence,
	motion,
	useMotionValue,
	useSpring,
	useTransform,
} from 'motion/react'
import {useState} from 'react'

export const AnimatedTooltip = ({
	items,
	className,
}: {
	items: {
		id: string
		firstName: string
		lastName: string
	}[]
	className?: string
}) => {
	const [hoveredItem, setHoveredItem] = useState<string | null>(null)
	const springConfig = {stiffness: 100, damping: 5}
	const x = useMotionValue(0)
	const rotate = useSpring(
		useTransform(x, [-100, 100], [-45, 45]),
		springConfig,
	)
	const translateX = useSpring(
		useTransform(x, [-100, 100], [-50, 50]),
		springConfig,
	)
	const handleMouseMove = (event: any) => {
		const halfWidth = event.target.offsetWidth / 2
		x.set(event.nativeEvent.offsetX - halfWidth)
	}

	return (
		<div className={cn('flex items-center gap-2', className)}>
			{items.map(item => (
				<div
					className="group relative -mr-4"
					key={item.id}
					onMouseEnter={() => setHoveredItem(item.id)}
					onMouseLeave={() => setHoveredItem(null)}
				>
					<AnimatePresence mode="popLayout">
						{hoveredItem === item.id ? (
							<motion.div
								initial={{opacity: 0, y: 20, scale: 0.6}}
								animate={{
									opacity: 1,
									y: 0,
									scale: 1,
									transition: {
										type: 'spring',
										stiffness: 260,
										damping: 10,
									},
								}}
								exit={{opacity: 0, y: 20, scale: 0.6}}
								style={{
									translateX: translateX,
									rotate: rotate,
									whiteSpace: 'nowrap',
								}}
								className="absolute -left-10 -top-12 z-50 flex flex-col items-center justify-center rounded-md bg-foreground px-4 py-2 text-xs shadow-xl"
							>
								<div className="absolute inset-x-10 -bottom-px z-30 h-px w-[20%] bg-gradient-to-r from-transparent via-primary-500 to-transparent" />
								<div className="absolute -bottom-px left-10 z-30 h-px w-[40%] bg-gradient-to-r from-transparent via-primary-500 to-transparent" />
								<div className="relative z-30 text-base font-bold text-background">
									{item.firstName} {item.lastName}
								</div>
							</motion.div>
						) : null}
					</AnimatePresence>
					<div
						onMouseMove={handleMouseMove}
						className="relative !m-0 flex size-10 items-center justify-center rounded-full border-2 border-background bg-secondary-100 object-top !p-0 font-heading text-xs uppercase transition duration-500 group-hover:z-30 group-hover:scale-105"
					>
						{item.firstName.charAt(0)}
						{item.lastName.charAt(0)}
					</div>
				</div>
			))}
		</div>
	)
}
