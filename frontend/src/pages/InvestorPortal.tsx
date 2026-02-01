import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '../contexts/ToastContext'
import api from '../services/api'
import {
  Search,
  Filter,
  Building2,
  Star,
  TrendingUp,
  TrendingDown,
  Plus,
  X,
  Loader2,
  ArrowRight,
} from 'lucide-react'

interface SearchFilters {
  query: string
  sector: string
  min_score: string
  max_score: string
  size: string
  esg_verified: boolean | null
}

export default function InvestorPortal() {
  const { showToast } = useToast()
  
  const [companies, setCompanies] = useState<any[]>([])
  const [sectors, setSectors] = useState<string[]>([])
  const [watchlist, setWatchlist] = useState<any[]>([])
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSearching, setIsSearching] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    sector: '',
    min_score: '',
    max_score: '',
    size: '',
    esg_verified: null,
  })

  useEffect(() => {
    fetchInitialData()
  }, [])

  const fetchInitialData = async () => {
    try {
      const [sectorsData, watchlistData, recsData] = await Promise.all([
        api.getSectors(),
        api.getWatchlist(),
        api.getRecommendations().catch(() => ({ recommendations: [] })),
      ])
      
      setSectors(sectorsData.sectors || [])
      setWatchlist(watchlistData)
      setRecommendations(recsData.recommendations || [])
      
      // Fetch some initial companies
      const companiesData = await api.getCompanies({ page_size: 10 })
      setCompanies(companiesData.companies || [])
    } catch (error) {
      console.error('Failed to fetch initial data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSearch = async () => {
    setIsSearching(true)
    try {
      const searchData: any = {}
      if (filters.query) searchData.query = filters.query
      if (filters.sector) searchData.sector = filters.sector
      if (filters.min_score) searchData.min_score = parseFloat(filters.min_score)
      if (filters.max_score) searchData.max_score = parseFloat(filters.max_score)
      if (filters.size) searchData.size = filters.size
      if (filters.esg_verified !== null) searchData.esg_verified = filters.esg_verified
      
      const results = await api.searchCompanies(searchData)
      setCompanies(results)
    } catch (error) {
      showToast('Search failed', 'error')
    } finally {
      setIsSearching(false)
    }
  }

  const handleAddToWatchlist = async (companyId: number) => {
    try {
      await api.addToWatchlist(companyId)
      showToast('Added to watchlist', 'success')
      const watchlistData = await api.getWatchlist()
      setWatchlist(watchlistData)
    } catch (error: any) {
      showToast(error.response?.data?.detail || 'Failed to add to watchlist', 'error')
    }
  }

  const handleRemoveFromWatchlist = async (watchlistId: number) => {
    try {
      await api.removeFromWatchlist(watchlistId)
      showToast('Removed from watchlist', 'success')
      const watchlistData = await api.getWatchlist()
      setWatchlist(watchlistData)
    } catch (error) {
      showToast('Failed to remove from watchlist', 'error')
    }
  }

  const isInWatchlist = (companyId: number) => {
    return watchlist.some((item) => item.company_id === companyId)
  }

  const getWatchlistId = (companyId: number) => {
    const item = watchlist.find((item) => item.company_id === companyId)
    return item?.id
  }

  const getScoreColor = (score: number) => {
    if (score >= 70) return 'text-green-600'
    if (score >= 50) return 'text-yellow-600'
    return 'text-red-500'
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="section bg-gray-50">
      <div className="container">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="heading-2 text-gray-900">Investor Portal</h1>
            <p className="text-gray-600 mt-1">
              Discover and analyze ESG performance across companies
            </p>
          </div>

          {/* Search Section */}
          <div className="dashboard-card mb-8">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search companies by name or ticker..."
                  value={filters.query}
                  onChange={(e) => setFilters({ ...filters, query: e.target.value })}
                  className="input-field pl-10"
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="btn-secondary flex items-center gap-2"
              >
                <Filter className="w-4 h-4" />
                Filters
              </button>
              <button
                onClick={handleSearch}
                disabled={isSearching}
                className="btn-primary flex items-center gap-2"
              >
                {isSearching ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                Search
              </button>
            </div>

            {/* Filters */}
            {showFilters && (
              <div className="mt-6 pt-6 border-t border-gray-100 grid md:grid-cols-4 gap-4">
                <div>
                  <label className="form-label">Sector</label>
                  <select
                    value={filters.sector}
                    onChange={(e) => setFilters({ ...filters, sector: e.target.value })}
                    className="input-field"
                  >
                    <option value="">All Sectors</option>
                    {sectors.map((sector) => (
                      <option key={sector} value={sector}>
                        {sector}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-label">Min ESG Score</label>
                  <input
                    type="number"
                    value={filters.min_score}
                    onChange={(e) => setFilters({ ...filters, min_score: e.target.value })}
                    className="input-field"
                    placeholder="0"
                    min="0"
                    max="100"
                  />
                </div>

                <div>
                  <label className="form-label">Max ESG Score</label>
                  <input
                    type="number"
                    value={filters.max_score}
                    onChange={(e) => setFilters({ ...filters, max_score: e.target.value })}
                    className="input-field"
                    placeholder="100"
                    min="0"
                    max="100"
                  />
                </div>

                <div>
                  <label className="form-label">Company Size</label>
                  <select
                    value={filters.size}
                    onChange={(e) => setFilters({ ...filters, size: e.target.value })}
                    className="input-field"
                  >
                    <option value="">All Sizes</option>
                    <option value="small">Small</option>
                    <option value="medium">Medium</option>
                    <option value="large">Large</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Recommendations */}
          {recommendations.length > 0 && (
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Recommended for You</h2>
              <div className="grid md:grid-cols-3 gap-4">
                {recommendations.slice(0, 3).map((rec) => (
                  <div key={rec.company_id} className="dashboard-card card-hover">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-900">{rec.company_name}</h3>
                        <p className="text-sm text-gray-500">{rec.sector}</p>
                      </div>
                      <div className={`text-2xl font-bold ${getScoreColor(rec.esg_score)}`}>
                        {rec.esg_score}
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 mb-4">{rec.match_reason}</p>
                    <div className="flex gap-2">
                      <Link
                        to={`/scorecard/${rec.company_id}`}
                        className="flex-1 text-center py-2 bg-primary-light text-primary rounded-lg text-sm font-medium hover:bg-primary/20 transition-colors"
                      >
                        View Scorecard
                      </Link>
                      {isInWatchlist(rec.company_id) ? (
                        <button
                          onClick={() => handleRemoveFromWatchlist(getWatchlistId(rec.company_id)!)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleAddToWatchlist(rec.company_id)}
                          className="p-2 text-primary hover:bg-primary-light rounded-lg transition-colors"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Watchlist */}
          {watchlist.length > 0 && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Your Watchlist</h2>
                <Link to="/compare" className="text-primary hover:text-primary-dark text-sm flex items-center gap-1">
                  Compare All <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                {watchlist.slice(0, 4).map((item) => (
                  <div key={item.id} className="dashboard-card">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium text-gray-900">{item.company_name}</h3>
                        <p className="text-sm text-gray-500">{item.sector}</p>
                      </div>
                      <button
                        onClick={() => handleRemoveFromWatchlist(item.id)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="mt-3">
                      {item.latest_score ? (
                        <div className={`text-xl font-bold ${getScoreColor(item.latest_score)}`}>
                          {item.latest_score}
                        </div>
                      ) : (
                        <div className="text-sm text-gray-400">No score</div>
                      )}
                    </div>
                    <Link
                      to={`/scorecard/${item.company_id}`}
                      className="mt-3 text-sm text-primary hover:underline flex items-center gap-1"
                    >
                      View Scorecard <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search Results */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              {filters.query || filters.sector ? 'Search Results' : 'All Companies'}
            </h2>
            
            {companies.length > 0 ? (
              <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Company</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Sector</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Size</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">ESG Score</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {companies.map((company) => (
                      <tr key={company.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-primary-light rounded-lg flex items-center justify-center">
                              <Building2 className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                              <div className="font-medium text-gray-900">{company.name}</div>
                              {company.ticker_symbol && (
                                <div className="text-sm text-gray-500">{company.ticker_symbol}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{company.sector}</td>
                        <td className="px-6 py-4">
                          <span className="badge badge-info capitalize">{company.size}</span>
                        </td>
                        <td className="px-6 py-4">
                          {company.latest_score ? (
                            <div className={`text-lg font-bold ${getScoreColor(company.latest_score.overall_score || company.latest_score)}`}>
                              {company.latest_score.overall_score || company.latest_score}
                            </div>
                          ) : (
                            <span className="text-sm text-gray-400">N/A</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/scorecard/${company.id}`}
                              className="text-primary hover:text-primary-dark text-sm font-medium"
                            >
                              View
                            </Link>
                            {isInWatchlist(company.id) ? (
                              <button
                                onClick={() => handleRemoveFromWatchlist(getWatchlistId(company.id)!)}
                                className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                title="Remove from watchlist"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            ) : (
                              <button
                                onClick={() => handleAddToWatchlist(company.id)}
                                className="p-1.5 text-primary hover:bg-primary-light rounded-lg transition-colors"
                                title="Add to watchlist"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12 bg-white rounded-2xl shadow-lg">
                <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No companies found</h3>
                <p className="text-gray-600">Try adjusting your search filters</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}