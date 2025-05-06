export async function loader() {
	throw new Error('Test error')
}

export default function ErrorPage() {
	return (
		<div>
			<h1>Unknown Route</h1>
		</div>
	)
}
