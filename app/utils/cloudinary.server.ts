import {writeAsyncIterableToWritable} from '@remix-run/node'
import cloudinary, {
	type UploadApiErrorResponse,
	type UploadApiResponse,
} from 'cloudinary'

cloudinary.v2.config({
	cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
	api_key: process.env.CLOUDINARY_API_KEY,
	api_secret: process.env.CLOUDINARY_API_SECRET,
})

export async function uploadImage({
	data,
	folderName,
}: {
	data: AsyncIterable<Uint8Array>
	folderName: string
}) {
	const uploadPromise = new Promise<UploadApiResponse>(
		async (resolve, reject) => {
			const uploadStream = cloudinary.v2.uploader.upload_stream(
				{folder: folderName},
				(
					error: UploadApiErrorResponse | undefined,
					result: UploadApiResponse | undefined,
				) => {
					if (error || !result) {
						reject(error)
						return
					}
					resolve(result)
				},
			)
			await writeAsyncIterableToWritable(data, uploadStream)
		},
	)
	return uploadPromise
}
