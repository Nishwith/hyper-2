import { createEnquiryHandler } from '../server/handler.ts'

// Live configuration is deliberately excluded from sample deployments.
export default { fetch: createEnquiryHandler({}, { production: false }) }
