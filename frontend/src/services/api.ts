import axios, { AxiosInstance, AxiosError } from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

class ApiService {
  private client: AxiosInstance
  private refreshPromise: Promise<string> | null = null

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('access_token')
        if (token) {
          config.headers.Authorization = `Bearer ${token}`
        }
        return config
      },
      (error) => Promise.reject(error)
    )

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config
        
        if (error.response?.status === 401 && originalRequest) {
          // Try to refresh token
          try {
            const newToken = await this.refreshToken()
            originalRequest.headers.Authorization = `Bearer ${newToken}`
            return this.client(originalRequest)
          } catch (refreshError) {
            // Refresh failed, logout user
            this.logout()
            window.location.href = '/login'
            return Promise.reject(refreshError)
          }
        }
        
        return Promise.reject(error)
      }
    )
  }

  private async refreshToken(): Promise<string> {
    if (this.refreshPromise) {
      return this.refreshPromise
    }

    this.refreshPromise = new Promise(async (resolve, reject) => {
      try {
        const refreshToken = localStorage.getItem('refresh_token')
        if (!refreshToken) {
          throw new Error('No refresh token')
        }

        const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refresh_token: refreshToken,
        })

        const { access_token, refresh_token } = response.data
        localStorage.setItem('access_token', access_token)
        localStorage.setItem('refresh_token', refresh_token)
        this.client.defaults.headers.common.Authorization = `Bearer ${access_token}`
        
        resolve(access_token)
      } catch (error) {
        reject(error)
      } finally {
        this.refreshPromise = null
      }
    })

    return this.refreshPromise
  }

  // Auth
  async login(email: string, password: string) {
    const formData = new URLSearchParams()
    formData.append('username', email)
    formData.append('password', password)

    const response = await this.client.post('/auth/login', formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    })
    
    const { access_token, refresh_token } = response.data
    localStorage.setItem('access_token', access_token)
    localStorage.setItem('refresh_token', refresh_token)
    this.client.defaults.headers.common.Authorization = `Bearer ${access_token}`
    
    return response.data
  }

  async register(data: {
    email: string
    password: string
    first_name: string
    last_name: string
    role: string
  }) {
    const response = await this.client.post('/auth/register', data)
    return response.data
  }

  async logout() {
    try {
      await this.client.post('/auth/logout')
    } finally {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
      delete this.client.defaults.headers.common.Authorization
    }
  }

  async getMe() {
    const response = await this.client.get('/auth/me')
    return response.data
  }

  // Companies
  async getCompanies(params?: {
    sector?: string
    size?: string
    esg_verified?: boolean
    search?: string
    page?: number
    page_size?: number
  }) {
    const response = await this.client.get('/companies/', { params })
    return response.data
  }

  async getCompany(id: number) {
    const response = await this.client.get(`/companies/${id}`)
    return response.data
  }

  async createCompany(data: any) {
    const response = await this.client.post('/companies/', data)
    return response.data
  }

  async updateCompany(id: number, data: any) {
    const response = await this.client.put(`/companies/${id}`, data)
    return response.data
  }

  async getMyCompany() {
    const response = await this.client.get('/companies/my/company')
    return response.data
  }

  async getSectors() {
    const response = await this.client.get('/companies/sectors')
    return response.data
  }

  // ESG Data
  async getESGData(companyId: number, year?: number) {
    const params = year ? { year } : {}
    const response = await this.client.get(`/esg-data/company/${companyId}`, { params })
    return response.data
  }

  async createESGData(data: any) {
    const response = await this.client.post('/esg-data/', data)
    return response.data
  }

  async updateESGData(id: number, data: any) {
    const response = await this.client.put(`/esg-data/${id}`, data)
    return response.data
  }

  // Carbon Data
  async getCarbonData(companyId: number, year?: number) {
    const params = year ? { year } : {}
    const response = await this.client.get(`/carbon/company/${companyId}`, { params })
    return response.data
  }

  async createCarbonData(data: any) {
    const response = await this.client.post('/carbon/', data)
    return response.data
  }

  async updateCarbonData(id: number, data: any) {
    const response = await this.client.put(`/carbon/${id}`, data)
    return response.data
  }

  async getCarbonTrend(companyId: number) {
    const response = await this.client.get(`/carbon/company/${companyId}/trend`)
    return response.data
  }

  async getNetZeroProgress(companyId: number) {
    const response = await this.client.get(`/carbon/company/${companyId}/net-zero-progress`)
    return response.data
  }

  // Scoring
  async calculateScore(esgDataId: number) {
    const response = await this.client.post(`/scoring/calculate/${esgDataId}`)
    return response.data
  }

  async getLatestScore(companyId: number) {
    const response = await this.client.get(`/scoring/company/${companyId}/latest`)
    return response.data
  }

  async getScoreHistory(companyId: number, years?: number) {
    const params = years ? { years } : {}
    const response = await this.client.get(`/scoring/company/${companyId}/history`, { params })
    return response.data
  }

  async getScorecard(companyId: number) {
    const response = await this.client.get(`/scoring/company/${companyId}/scorecard`)
    return response.data
  }

  async compareCompanies(companyIds: number[], year?: number) {
    const response = await this.client.post('/scoring/compare', {
      company_ids: companyIds,
      year,
    })
    return response.data
  }

  async getPeerBenchmark(companyId: number) {
    const response = await this.client.get(`/scoring/company/${companyId}/benchmark`)
    return response.data
  }

  async getLeaderboard(sector?: string, year?: number, limit?: number) {
    const params: any = {}
    if (sector) params.sector = sector
    if (year) params.year = year
    if (limit) params.limit = limit
    
    const response = await this.client.get('/scoring/leaderboard', { params })
    return response.data
  }

  // Investors
  async getInvestorProfile() {
    const response = await this.client.get('/investors/profile')
    return response.data
  }

  async createInvestorProfile(data: any) {
    const response = await this.client.post('/investors/profile', data)
    return response.data
  }

  async getWatchlist() {
    const response = await this.client.get('/investors/watchlist')
    return response.data
  }

  async addToWatchlist(companyId: number, notes?: string) {
    const response = await this.client.post('/investors/watchlist', {
      company_id: companyId,
      notes,
    })
    return response.data
  }

  async removeFromWatchlist(watchlistId: number) {
    const response = await this.client.delete(`/investors/watchlist/${watchlistId}`)
    return response.data
  }

  async searchCompanies(searchData: any) {
    const response = await this.client.post('/investors/search', searchData)
    return response.data
  }

  async getRecommendations() {
    const response = await this.client.get('/investors/recommendations')
    return response.data
  }

  // Admin
  async getDashboardStats() {
    const response = await this.client.get('/admin/dashboard')
    return response.data
  }

  async getUsers(params?: { role?: string; is_active?: boolean; page?: number; page_size?: number }) {
    const response = await this.client.get('/admin/users', { params })
    return response.data
  }

  async deactivateUser(userId: number) {
    const response = await this.client.post(`/admin/users/${userId}/deactivate`)
    return response.data
  }

  async getPendingVerifications() {
    const response = await this.client.get('/admin/pending-verifications')
    return response.data
  }

  async verifyCompany(companyId: number, status: string, notes?: string) {
    const response = await this.client.post(`/admin/companies/${companyId}/verify`, {
      status,
      notes,
    })
    return response.data
  }

  async getPendingESGVerifications() {
    const response = await this.client.get('/admin/pending-esg-verifications')
    return response.data
  }

  async verifyESGData(esgDataId: number, verified: boolean, notes?: string) {
    const response = await this.client.post('/admin/esg-data/verify', {
      esg_data_id: esgDataId,
      verified,
      notes,
    })
    return response.data
  }

  private logout() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
  }
}

export const api = new ApiService()
export default api
