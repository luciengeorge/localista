import {Link} from '@remix-run/react'

export function Error({
	statusCode,
	children,
}: {
	statusCode: number
	children: React.ReactNode | React.ReactNode[]
}) {
	return (
		<main className="grid h-full my-auto place-items-center px-6 py-24 sm:py-32 lg:px-8 mb-auto">
			<div className="text-center">
				<h3 className="font-semibold text-primary">{statusCode}</h3>
				{children}
			</div>
		</main>
	)
}

export function Title({children}: {children: React.ReactNode}) {
	return <h1 className="text-2xl font-bold text-gray-900">{children}</h1>
}

Error.Title = Title

export function Message({children}: {children: React.ReactNode}) {
	return <p className="mt-2 text-base leading-7 text-gray-600">{children}</p>
}

Error.Message = Message

export function CTA({to, children}: {to: string; children: React.ReactNode}) {
	return (
		<Link to={to} target="_top">
			{children}
		</Link>
	)
}

Error.CTA = CTA
