export async function loader() {
	return {
		associatedApplications: [
			{
				applicationId: process.env.MICROSOFT_APPLICATION_ID,
			},
		],
	}
}
