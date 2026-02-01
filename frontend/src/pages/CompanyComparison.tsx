import { useEffect, useState } from 'react'
import { useToast } from '../contexts/ToastContext'
import api from '../services/api'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from 'recharts'
import {
  Plus,
  X,
  Loader2,
  Building2,
  ArrowRight,
  Download,
} from 'lucide-react'

interface CompanyOption {
  id: number
  name: string
  sector: string
  ticker_symbol?: string
}

export default function CompanyComparison() {
  const { showToast } = useToast()
  
  const [companies, setCompanies] = useState<CompanyOption[]>([])
  const [selectedCompanies, setSelectedCompanies] = useState<number[]>([])
  const [comparisonData, setComparisonData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isComparing, setIsComparing] = useState(false)
  const [showSelector, setShowSelector] = useState(false)

  useEffect(() => {
    fetchCompanies()
  }, [])

  const fetchCompanies = async () => {
    try {
      const data = await api.getCompanies({ page_size: 100 })
      setCompanies(data.companies || [])
    } catch (error) {
      console.error('Failed to fetch companies:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCompare = async () => {
    if (selectedCompanies.length < 2) {
      showToast('Please select at least 2 companies to compare', 'error')
      return
    }

    setIsComparing(true)
    try {
      const data = await api.compareCompanies(selectedCompanies)
      setComparisonData(data)
    } catch (error) {
      showToast('Comparison failed', 'error')
    } finally {
      setIsComparing(false)
    }
  }

  const handleAddCompany = (companyId: number) => {
    if (selectedCompanies.includes(companyId)) {
      showToast('Company already selected', 'error')
      return
    }
    if (selectedCompanies.length >= 5) {
      showToast('Maximum 5 companies can be compared', 'error')
      return
    }
    setSelectedCompanies([...selectedCompanies, companyId])
    setShowSelector(false)
  }

  const handleRemoveCompany = (companyId: number) => {
    setSelectedCompanies(selectedCompanies.filter((id) => id !== companyId))
    if (comparisonData) {
      // Remove from comparison data
      const newCompanies = comparisonData.companies.filter((c: any) => c.company_id !== companyId)
      setComparisonData({ ...comparisonData, companies: newCompanies })
    }
  }

  const getSelectedCompanyDetails = () => {
    return companies.filter((c) => selectedCompanies.includes(c.id))
  }

  const getScoreColor = (score: number) => {
    if (score >= 70) return '#10b981'
    if (score >= 50) return '#f59e0b'
    return '#ef4444'
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  const selectedDetails = getSelectedCompanyDetails()

  return (
    <div className="section bg-gray-50">
      <div className="container">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="heading-2 text-gray-900">Company Comparison</h1>
            <p className="text-gray-600 mt-1">
              Compare ESG performance across multiple companies
            </p>
          </div>

          {/* Company Selector */}
          <div className="dashboard-card mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Selected Companies</h3>
            
            <div className="flex flex-wrap gap-3 mb-4">
              {selectedDetails.map((company) => (
                <div
                  key={company.id}
                  className="flex items-center gap-2 px-4 py-2 bg-primary-light rounded-lg"
                >
                  <Building2 className="w-4 h-4 text-primary" />
                  <span className="font-medium text-gray-900">{company.name}</span>
                  <button
                    onClick={() => handleRemoveCompany(company.id)}
                    className="ml-2 text-gray-500 hover:text-red-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              
              {selectedCompanies.length < 5 && (
                <button
                  onClick={() => setShowSelector(!showSelector)}
                  className="flex items-center gap-2 px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-primary hover:text-primary transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Company
                </button>
              )}
            </div>

            {showSelector && (
              <div className="mt-4 p-4 bg-gray-50 rounded-xl">
                <div className="grid md:grid-cols-3 gap-3 max-h-64 overflow-y-auto">
                  {companies
                    .filter((c) => !selectedCompanies.includes(c.id))
                    .map((company) => (
                      <button
                        key={company.id}
                        onClick={() => handleAddCompany(company.id)}
                        className="flex items-center gap-3 p-3 bg-white rounded-lg hover:shadow-md transition-shadow text-left"
                      >
                        <div className="w-8 h-8 bg-primary-light rounded-lg flex items-center justify-center">
                          <Building2 className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <div className="font-medium text-gray-900 text-sm">{company.name}</div>
                          <div className="text-xs text-gray-500">{company.sector}</div>
                        </div>
                      </button>
                    ))}
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-4">
              <button
                onClick={handleCompare}
                disabled={selectedCompanies.length < 2 || isComparing}
                className="btn-primary flex items-center gap-2"
              >
                {isComparing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Comparing...
                  </>
                ) : (
                  <>
                    Compare
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
              
              {comparisonData && (
                <button
                  onClick={() => showToast('Export feature coming soon', 'info')}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Export
                </button>
              )}
            </div>
          </div>

          {/* Comparison Results */}
          {comparisonData && comparisonData.companies.length > 0 && (
            <div className="space-y-8">
              {/* Summary Table */}
              <div className="dashboard-card">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">Comparison Summary</h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Metric</th>
                        {comparisonData.companies.map((company: any) => (
                          <th key={company.company_id} className="text-center py-3 px-4 text-sm font-semibold text-gray-600">
                            {company.company_name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-gray-100">
                        <td className="py-3 px-4 text-sm text-gray-600">Overall Score</td>
                        {comparisonData.companies.map((company: any) => (
                          <td key={company.company_id} className="text-center py-3 px-4">
                            <span 
                              className="text-xl font-bold"
                              style={{ color: getScoreColor(company.overall_score) }}
                            >
                              {company.overall_score}
                            </span>
                          </td>
                        ))}
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="py-3 px-4 text-sm text-gray-600">Environmental</td>
                        {comparisonData.companies.map((company: any) => (
                          <td key={company.company_id} className="text-center py-3 px-4">
                            <span className="font-medium text-green-600">{company.environmental_score}</span>
                          </td>
                        ))}
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="py-3 px-4 text-sm text-gray-600">Social</td>
                        {comparisonData.companies.map((company: any) => (
                          <td key={company.company_id} className="text-center py-3 px-4">
                            <span className="font-medium text-blue-600">{company.social_score}</span>
                          </td>
                        ))}
                      </tr>
                      <tr className="border-b border-gray-100">
                        <td className="py-3 px-4 text-sm text-gray-600">Governance</td>
                        {comparisonData.companies.map((company: any) => (
                          <td key={company.company_id} className="text-center py-3 px-4">
                            <span className="font-medium text-purple-600">{company.governance_score}</span>
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="py-3 px-4 text-sm text-gray-600">Sector</td>
                        {comparisonData.companies.map((company: any) => (
                          <td key={company.company_id} className="text-center py-3 px-4 text-sm text-gray-500">
                            {company.sector}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Bar Chart */}
              <div className="dashboard-card">
                <h3 className="text-lg font-semibold text-gray-900 mb-6">Score Comparison</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={comparisonData.companies}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis 
                        dataKey="company_name" 
                        tick={{ fontSize: 12 }}
                        interval={0}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis domain={[0, 100]} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="overall_score" name="Overall" fill="#1ba44a" />
                      <Bar dataKey="environmental_score" name="Environmental" fill="#10b981" />
                      <Bar dataKey="social_score" name="Social" fill="#3b82f6" />
                      <Bar dataKey="governance_score" name="Governance" fill="#8b5cf6" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Rankings */}
              {comparisonData.rankings && (
                <div className="grid md:grid-cols-2 gap-8">
                  <div className="dashboard-card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Overall Ranking</h3>
                    <div className="space-y-3">
                      {comparisonData.rankings.overall?.map((company: any, index: number) => (
                        <div
                          key={company.company_id}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                        >
                          <div className="flex items-center gap-3">
                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-medium ${
                              index === 0 ? 'bg-yellow-100 text-yellow-700' :
                              index === 1 ? 'bg-gray-200 text-gray-700' :
                              index === 2 ? 'bg-orange-100 text-orange-700' :
                              'bg-gray-100 text-gray-600'
                            }`}>
                              {index + 1}
                            </span>
                            <span className="font-medium text-gray-900">{company.company_name}</span>
                          </div>
                          <span className="text-lg font-bold text-primary">{company.overall_score}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="dashboard-card">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Environmental Ranking</h3>
                    <div className="space-y-3">
                      {comparisonData.rankings.environmental?.map((company: any, index: number) => (
                        <div
                          key={company.company_id}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                        >
                          <div className="flex items-center gap-3">
                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-medium ${
                              index === 0 ? 'bg-yellow-100 text-yellow-700' :
                              index === 1 ? 'bg-gray-200 text-gray-700' :
                              index === 2 ? 'bg-orange-100 text-orange-700' :
                              'bg-gray-100 text-gray-600'
                            }`}>
                              {index + 1}
                            </span>
                            <span className="font-medium text-gray-900">{company.company_name}</span>
                          </div>
                          <span className="text-lg font-bold text-green-600">{company.environmental_score}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Sector Average (if same sector) */}
              {comparisonData.sector_average && Object.keys(comparisonData.sector_average).length > 0 && (
                <div className="dashboard-card">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Sector Average</h3>
                  <div className="grid md:grid-cols-4 gap-6">
                    <div className="text-center p-4 bg-gray-50 rounded-xl">
                      <div className="text-3xl font-bold text-primary">
                        {comparisonData.sector_average.overall?.toFixed(1) || 'N/A'}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">Overall</div>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-xl">
                      <div className="text-3xl font-bold text-green-600">
                        {comparisonData.sector_average.environmental?.toFixed(1) || 'N/A'}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">Environmental</div>
                    </div>
                    <div className="text-center p-4 bg-blue-50 rounded-xl">
                      <div className="text-3xl font-bold text-blue-600">
                        {comparisonData.sector_average.social?.toFixed(1) || 'N/A'}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">Social</div>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-xl">
                      <div className="text-3xl font-bold text-purple-600">
                        {comparisonData.sector_average.governance?.toFixed(1) || 'N/A'}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">Governance</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}