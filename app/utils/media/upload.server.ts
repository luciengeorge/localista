import {type FileUpload} from '@mjackson/form-data-parser'

export function createMemoryUploadHandler(
	options: {
		maxPartSize: number
	} = {
		maxPartSize: Infinity,
	},
) {
	return async (file: FileUpload) => {
		const chunks = []
		let fileSize = 0
		const reader = file.stream().getReader()
		while (fileSize <= options.maxPartSize) {
			const {done, value} = await reader.read()
			if (done) break
			chunks.push(value)
			fileSize += value.length
		}

		return new File(chunks, file.name, {type: file.type})
	}
}
