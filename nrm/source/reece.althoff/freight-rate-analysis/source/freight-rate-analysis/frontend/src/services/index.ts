// Active service layer — switches between mock and api via VITE_USE_MOCK_SERVICES
export { homeService } from './mock/homeService.mock'
export { dieselPriceService } from './mock/dieselPriceService.mock'
export { customerService } from './mock/customerService.mock'
export { rateCardService } from './mock/rateCardService.mock'
export { adminService } from './mock/adminService.mock'
export { lumperService } from './mock/lumperService.mock'
// Phase 2: swap mock imports for api/ imports when VITE_USE_MOCK_SERVICES=false
