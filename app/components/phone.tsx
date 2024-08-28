import React, {useEffect, useRef, useState} from 'react'
import deviceAssetUrl from '~/assets/images/device.webp'
import dynamicIslandAssetUrl from '~/assets/images/dynamic-island.webp'
import statusBarBlackAssetUrl from '~/assets/images/status-bar-black.webp'
import statusBarWhiteAssetUrl from '~/assets/images/status-bar-white.webp'
import {cn} from '~/utils/misc'

type DeviceType = 'iPhone 15 Pro'
type StatusBarColor = 'black' | 'white'
type HomeIndicatorColor = 'black' | 'white'

interface DeviceImages {
	deviceImage: string
	statusBarImage: string
	dynamicIslandImage: string
}

function importDeviceImages(
	device: DeviceType,
	statusBarColor: StatusBarColor,
): DeviceImages {
	const filenames = {
		deviceImage: deviceAssetUrl,
		statusBarImage:
			statusBarColor === 'black'
				? statusBarBlackAssetUrl
				: statusBarWhiteAssetUrl,
		dynamicIslandImage: dynamicIslandAssetUrl,
	}
	switch (device) {
		case 'iPhone 15 Pro':
			return {
				deviceImage: filenames.deviceImage,
				statusBarImage: filenames.statusBarImage,
				dynamicIslandImage: filenames.dynamicIslandImage,
			}
		default:
			throw new Error(`Unsupported device type: ${device}`)
	}
}

interface ClockProps {
	live: boolean
}

function Clock({live}: ClockProps): JSX.Element {
	const [currentTime, setCurrentTime] = useState<Date>(new Date())

	useEffect(() => {
		if (live) {
			const timer = setInterval(() => {
				setCurrentTime(new Date())
			}, 1000)
			return () => clearInterval(timer)
		}
	}, [live])

	function formatTime(date: Date): string {
		const hours = date.getHours()
		const minutes = date.getMinutes()
		const formattedHours = hours % 12 || 12
		const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes
		return `${formattedHours}:${formattedMinutes}`
	}

	return (
		<div className="absolute top-[59px] left-[66px] w-[88px] text-center text-[17px] font-medium tracking-[0.5px] font-sans">
			{live ? formatTime(currentTime) : '9:41'}
		</div>
	)
}

interface StatusBarProps {
	background: string
	color: StatusBarColor
	children: React.ReactNode
}

function StatusBar({background, color, children}: StatusBarProps): JSX.Element {
	return (
		<div
			className="w-[393px] h-[54px] bg-no-repeat bg-right"
			style={{
				backgroundImage: `url(${background})`,
				backgroundSize: '143px 54px',
				color: color === 'white' ? 'white' : 'black',
			}}
		>
			{children}
		</div>
	)
}

interface DynamicIslandProps {
	background: string
}

function DynamicIsland({background}: DynamicIslandProps): JSX.Element {
	return (
		<div
			className="w-[127px] h-[37px] absolute top-[52px] left-1/2 transform -translate-x-1/2 bg-cover"
			style={{backgroundImage: `url(${background})`}}
		/>
	)
}

interface HomeIndicatorProps {
	color: HomeIndicatorColor
}

function HomeIndicator({color}: HomeIndicatorProps): JSX.Element {
	return (
		<div
			className={`h-[5px] w-[138px] absolute bottom-[48px] left-1/2 transform -translate-x-1/2 rounded-[2.5px] ${color === 'white' ? 'bg-white' : 'bg-black'}`}
		/>
	)
}

interface ScreenProps {
	contentBackgroundColor: string
	children: React.ReactNode
}

function Screen({contentBackgroundColor, children}: ScreenProps): JSX.Element {
	return (
		<div
			className="w-[393px] h-[852px] rounded-[56px] flex flex-col overflow-scroll"
			style={{background: contentBackgroundColor}}
		>
			{children}
		</div>
	)
}

interface PhoneProps {
	deviceType?: DeviceType
	liveClock?: boolean
	statusBarColor?: StatusBarColor
	homeIndicatorColor?: HomeIndicatorColor
	contentBackgroundColor?: string
	children: React.ReactNode
	containerRef?: React.RefObject<HTMLDivElement>
	className?: string
}

export function Phone({
	deviceType = 'iPhone 15 Pro',
	liveClock = true,
	statusBarColor = 'black',
	homeIndicatorColor = 'black',
	contentBackgroundColor = '#ffffff',
	children,
	containerRef,
	className,
}: PhoneProps): JSX.Element {
	const phoneRef = useRef<HTMLDivElement>(null)
	const {
		deviceImage: DeviceImage,
		statusBarImage: StatusBarImage,
		dynamicIslandImage: DynamicIslandImage,
	} = importDeviceImages(deviceType, statusBarColor)

	useEffect(() => {
		function resizePhone() {
			if (phoneRef.current) {
				const phoneWidth = 473
				const phoneHeight = 932
				const dimensions = containerRef?.current?.getBoundingClientRect()
				const windowWidth = dimensions ? dimensions.width : window.innerWidth
				const windowHeight = dimensions ? dimensions.height : window.innerHeight
				const margin = 40 // Increased margin for more space around the phone
				const availableWidth = windowWidth - margin * 2
				const availableHeight = windowHeight - margin * 2
				const scaleWidth = availableWidth / phoneWidth
				const scaleHeight = availableHeight / phoneHeight
				const scale = Math.min(scaleWidth, scaleHeight, 1) // Limit max scale to 1
				phoneRef.current.style.transform = `scale(${scale})`
			}
		}
		resizePhone()
		window.addEventListener('resize', resizePhone)
		return () => window.removeEventListener('resize', resizePhone)
	}, [containerRef])

	return (
		<div
			className={cn(
				'flex justify-center items-center w-full h-full',
				className,
			)}
		>
			<div
				ref={phoneRef}
				className="w-[473px] h-[932px] relative transform-origin-center flex justify-center items-start shrink-0 will-change-transform"
			>
				<div
					className="w-full h-full flex justify-center items-center bg-cover bg-center"
					style={{backgroundImage: `url(${DeviceImage})`}}
				>
					<Screen contentBackgroundColor={contentBackgroundColor}>
						<StatusBar background={StatusBarImage} color={statusBarColor}>
							<DynamicIsland background={DynamicIslandImage} />
							<Clock live={liveClock} />
						</StatusBar>
						<div className="flex-grow overflow-auto">{children}</div>{' '}
						<HomeIndicator color={homeIndicatorColor} />
					</Screen>
				</div>
			</div>
		</div>
	)
}
