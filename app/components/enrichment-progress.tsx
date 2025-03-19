import {Cancel01Icon, CheckmarkBadge01Icon} from '@hugeicons/react'
import {useRealtimeRun} from '@trigger.dev/react-hooks'
import {useEffect, useState} from 'react'
import {type enrichTask} from '~/tasks/enrich-task'
import {Spinner} from './spinner'
import {Alert, AlertDescription, AlertTitle} from './ui/alert'

interface Service {
	name: string
	color: string
	status: 'pending' | 'processing' | 'completed' | 'error'
	error?: string
}

const SERVICES = [
	{name: 'Apollo.io', color: '#4f46e5', status: 'pending'} as const,
	{name: 'Contact Out', color: '#0ea5e9', status: 'pending'} as const,
	{name: 'Any Mail Finder', color: '#10b981', status: 'pending'} as const,
	{name: 'Rocket Search', color: '#f59e0b', status: 'pending'} as const,
	{name: 'Coresignal', color: '#ef4444', status: 'pending'} as const,
	{name: 'People Data Labs', color: '#8b5cf6', status: 'pending'} as const,
]

export function EnrichmentProgress({
	runId,
	accessToken,
}: {
	runId: string
	accessToken: string
}) {
	const {run, error} = useRealtimeRun<typeof enrichTask>(runId, {
		accessToken,
	})
	const [services, setServices] = useState<Service[]>(SERVICES)
	const [activeIndex, setActiveIndex] = useState(0)
	const [errorMessage, setErrorMessage] = useState<string | null>(null)

	const inProgress =
		!run ||
		run.status === 'EXECUTING' ||
		run.status === 'WAITING_FOR_DEPLOY' ||
		run.status === 'QUEUED' ||
		run.status === 'REATTEMPTING' ||
		run.status === 'DELAYED'

	// Extract error message when task fails
	useEffect(() => {
		if (run?.status === 'FAILED' || run?.output?.status === 'error') {
			// Check for run error first, then output error
			if (run.error) {
				setErrorMessage('Enrichment failed with an unknown error')
			} else if (run?.output?.message) {
				setErrorMessage(run.output.message)
			} else {
				setErrorMessage('Enrichment failed with an unknown error')
			}

			// Mark the current service as failed
			if (activeIndex < services.length) {
				setServices(prev => {
					const updated = [...prev]
					updated[activeIndex].status = 'error'
					updated[activeIndex].error = errorMessage || 'Service failed'
					return updated
				})
			}
		}
	}, [
		run?.status,
		run?.output?.status,
		run?.error,
		run?.output?.message,
		activeIndex,
		services.length,
		errorMessage,
	])

	useEffect(() => {
		if (!inProgress) {
			return
		}

		if (activeIndex === services.length) {
			setServices(SERVICES)
			setActiveIndex(0)
			return
		}

		setServices(prev => {
			const updated = [...prev]
			updated[activeIndex].status = 'processing'
			return updated
		})

		const completionDelay = setTimeout(
			() => {
				setServices(prev => {
					const updated = [...prev]
					updated[activeIndex].status = 'completed'
					return updated
				})

				setTimeout(() => {
					setActiveIndex(prev => prev + 1)
				}, 800)
			},
			1500 + Math.random() * 1500,
		)

		return () => {
			clearTimeout(completionDelay)
		}
	}, [activeIndex, inProgress, services.length])

	if (error) {
		return (
			<Alert variant="destructive" className="my-3">
				<AlertTitle>
					<div className="flex items-center gap-2">
						<Cancel01Icon className="size-4 text-destructive" />
						<span className="font-medium">Connection Error</span>
					</div>
				</AlertTitle>
				<AlertDescription>
					{error.message || "Couldn't connect to enrichment service"}
				</AlertDescription>
			</Alert>
		)
	}

	return (
		<Alert
			variant={
				inProgress
					? 'default'
					: run?.output?.status === 'error'
						? 'destructive'
						: 'success'
			}
			className="my-3"
		>
			<AlertTitle>
				{inProgress ? (
					'Enriching...'
				) : run?.output?.status === 'error' ? (
					<div className="flex items-center gap-2">
						<Cancel01Icon className="size-4 text-destructive" />
						<span className="font-medium">Enrichment Failed</span>
					</div>
				) : (
					<div className="flex items-center gap-2">
						<CheckmarkBadge01Icon className="size-4 text-success" />
						<span className="font-medium">Enrichment complete</span>
					</div>
				)}
			</AlertTitle>
			<AlertDescription>
				{inProgress ? (
					<div className="relative h-12 overflow-hidden border border-gray-100 rounded-md bg-gray-50">
						{services.map((service, index) => (
							<div
								key={service.name}
								className={`absolute inset-0 py-2 px-3 flex items-center transition-all duration-500 ease-in-out ${
									index < activeIndex
										? '-translate-y-full opacity-0'
										: index > activeIndex
											? 'translate-y-full opacity-0'
											: 'translate-y-0 opacity-100'
								}`}
							>
								<div
									className="w-6 h-6 rounded-full flex items-center justify-center text-white font-bold text-xs mr-3"
									style={{backgroundColor: service.color}}
								>
									{service.name.charAt(0)}
								</div>

								<span className="font-medium flex-1">{service.name}</span>

								<div className="ml-2">
									{service.status === 'pending' && (
										<span className="text-gray-400 text-xs">Waiting</span>
									)}

									<Spinner
										active={service.status === 'processing'}
										className="size-4 text-primary"
									/>

									{service.status === 'completed' && (
										<CheckmarkBadge01Icon className="size-4 text-success" />
									)}

									{service.status === 'error' && (
										<Cancel01Icon className="size-4 text-destructive" />
									)}
								</div>
							</div>
						))}
					</div>
				) : run?.output?.status === 'error' ? (
					<div className="text-sm text-destructive">
						{errorMessage || "Couldn't complete enrichment. Please try again."}
					</div>
				) : null}

				{!inProgress && run?.output?.status === 'success' && (
					<div className="text-sm text-success mt-2">
						Successfully enriched contact information.
					</div>
				)}
			</AlertDescription>
		</Alert>
	)
}
