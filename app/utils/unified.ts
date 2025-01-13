import { UnifiedTo } from "@unified-api/typescript-sdk";

export const unified = new UnifiedTo({
	security: {
		jwt: process.env.UNIFIED_API_TOKEN, 
	},
	//serverIdx: 1,
})

