import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import api from '../services/api'
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import {
  Award,
  TrendingUp,
  TrendingDown,
  Users,
  Building2,
  Leaf,
  Shield,
  ArrowRight,
  Loader2,
  Download,
  Share2,
} from 'lucide-react'

interface ScorecardData {
  company: any
  latest_score: any
  historical_scores: any[]
  peer_ranking: any
  category_breakdown: any
}

export default function Scorecard() {
  const { companyId } = useParams()
  const { user } = useAuth()
  const { showToast } = useToast()
  
  const [data, setData] = useState<ScorecardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [benchmark, setBenchmark] = useState<any>(null)

  useEffect(() => {
    fetchScorecard()
  }, [companyId])

  const fetchScorecard = async () => {
    try {
      let targetCompanyId = companyId
      
      // If no companyId provided, get user's company
      if (!targetCompanyId && user?.role === 'company_admin') {
        const company = await api.getMyCompany()
        targetCompanyId = company.id
      }
      
      if (!targetCompanyId) {
        showToast('No company specified', 'error')
        setIsLoading(false)
        return
      }

      const [scorecardData, benchmarkData] = await Promise.all([
        api.getScorecard(parseInt(targetCompanyId)),
        api.getPeerBenchmark(parseInt(targetCompanyId)).catch(() => null),
      ])
      
      setData(scorecardData)
      setBenchmark(benchmarkData)
    } catch (error) {
      console.error('Failed to fetch scorecard:', error)
      showToast('Failed to load scorecard', 'error')
    } finally {
      setIsLoading(false)
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 70) return '#10b981'
    if (score >= 50) return '#f59e0b'
    return '#ef4444'
  }

  const getScoreLabel = (score: number) => {
    if (score >= 70) return 'Excellent'
    if (score >= 50) return 'Good'
    if (score >= 30) return 'Average'
    return 'Needs Improvement'
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="section bg-gray-50">
        <div className="container">
          <div className="max-w-2xl mx-auto text-center py-16">
            <Award className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="heading-3 text-gray-900 mb-2">No Scorecard Available</h2>
            <p className="text-gray-600 mb-6">
              This company hasn't been scored yet. ESG data needs to be submitted and calculated first.
            </p>
            {user?.role === 'company_admin' && (
              <Link to="/esg-data" className="btn-primary">
                Submit ESG Data
              </Link>
            )}
          </div>
        </div>
      </div>
    )
  }

  const { company, latest_score, historical_scores, peer_ranking, category_breakdown } = data

  const pieData = [
    { name: 'Environmental', value: latest_score.environmental_score, color: '#10b981' },
    { name: 'Social', value: latest_score.social_score, color: '#3b82f6' },
    { name: 'Governance', value: latest_score.governance_score, color: '#8b5cf6' },
  ]

  const historicalData = historical_scores.map((s) => ({
    year: s.reporting_year,
    overall: s.overall_score,
    environmental: s.environmental_score,
    social: s.social_score,
    governance: s.governance_score,
  })).reverse()

  return (
    <div className="section bg-gray-50">
      <div className="container">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-primary-light rounded-2xl flex items-center justify-center">
                <Building2 className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h1 className="heading-2 text-gray-900">{company.name}</h1>
                <div className="flex items-center gap-2 mt-1">
                  <span className="badge badge-info">{company.sector}</span>
                  {company.ticker_symbol && (
                    <span className="text-gray-500">{company.ticker_symbol}</span>
                  )}
                </div>
              </div>
            </div>
            
            <div className="flex gap-3">
              <button 
                onClick={() => showToast('Download feature coming soon', 'info')}
                className="btn-secondary flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Export
              </button>
              <button 
                onClick={() => showToast('Share feature coming soon', 'info')}
                className="btn-secondary flex items-center gap-2"
              >
                <Share2 className="w-4 h-4" />
                Share
              </button>
            </div>
          </div>

          {/* Overall Score Card */}
          <div className="dashboard-card mb-8">
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Score */}
              <div className="text-center lg:border-r border-gray-100">
                <div className="text-sm text-gray-500 mb-2">Overall ESG Score</div>
                <div 
                  className="text-7xl font-bold"
                  style={{ color: getScoreColor(latest_score.overall_score) }}
                >
                  {latest_score.overall_score}
                </div>
                <div className="text-lg font-medium text-gray-700 mt-2">
                  {getScoreLabel(latest_score.overall_score)}
                </div>
                <div className="text-sm text-gray-500 mt-1">
                  {latest_score.overall_percentile && (
                    <>Percentile: {latest_score.overall_percentile}th</>
                  )}
                </div>
              </div>

              {/* Category Breakdown */}
              <div className="lg:col-span-2">
                <div className="grid md:grid-cols-3 gap-6">
                  {/* Environmental */}
                  <div className="text-center p-4 bg-green-50 rounded-xl">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                      <Leaf className="w-5 h-5 text-green-600" />
                    </div>
                    <div className="text-3xl font-bold text-green-600">
                      {latest_score.environmental_score}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">Environmental</div>
                    {category_breakdown?.environmental?.weight && (
                      <div className="text-xs text-gray-400 mt-1">
                        Weight: {(category_breakdown.environmental.weight * 100).toFixed(0)}%
                      </div>
                    )}
                  </div>

                  {/* Social */}
                  <div className="text-center p-4 bg-blue-50 rounded-xl">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                      <Users className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="text-3xl font-bold text-blue-600">
                      {latest_score.social_score}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">Social</div>
                    {category_breakdown?.social?.weight && (
                      <div className="text-xs text-gray-400 mt-1">
                        Weight: {(category_breakdown.social.weight * 100).toFixed(0)}%
                      </div>
                    )}
                  </div>

                  {/* Governance */}
                  <div className="text-center p-4 bg-purple-50 rounded-xl">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                      <Shield className="w-5 h-5 text-purple-600" />
                    </div>
                    <div className="text-3xl font-bold text-purple-600">
                      {latest_score.governance_score}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">Governance</div>
                    {category_breakdown?.governance?.weight && (
                      <div className="text-xs text-gray-400 mt-1">
                        Weight: {(category_breakdown.governance.weight * 100).toFixed(0)}%
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid lg:grid-cols-2 gap-8 mb-8">
            {/* Score Distribution */}
            <div className="dashboard-card">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Score Distribution</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Peer Comparison */}
            <div className="dashboard-card">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Peer Comparison</h3>
              {peer_ranking ? (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Your Score</span>
                    <span className="text-2xl font-bold text-primary">{latest_score.overall_score}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Sector Average</span>
                    <span className="text-xl font-semibold text-gray-700">{peer_ranking.sector_average}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Sector Best</span>
                    <span className="text-xl font-semibold text-green-600">{peer_ranking.sector_best}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Your Ranking</span>
                    <span className="text-xl font-semibold text-primary">
                      {peer_ranking.peers_below + 1} of {peer_ranking.peer_count}
                    </span>
                  </div>
                  
                  <div className="pt-4 border-t border-gray-100">
                    <div className="flex items-center gap-2 text-sm">
                      {latest_score.overall_score > peer_ranking.sector_average ? (
                        <>
                          <TrendingUp className="w-4 h-4 text-green-500" />
                          <span className="text-green-600">
                            Above average by {(latest_score.overall_score - peer_ranking.sector_average).toFixed(1)} points
                          </span>
                        </>
                      ) : (
                        <>
                          <TrendingDown className="w-4 h-4 text-yellow-500" />
                          <span className="text-yellow-600">
                            Below average by {(peer_ranking.sector_average - latest_score.overall_score).toFixed(1)} points
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No peer data available
                </div>
              )}
            </div>
          </div>

          {/* Historical Trend */}
          {historicalData.length > 1 && (
            <div className="dashboard-card mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Historical Trend</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={historicalData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="year" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="overall" name="Overall" fill="#1ba44a" />
                    <Bar dataKey="environmental" name="Environmental" fill="#10b981" />
                    <Bar dataKey="social" name="Social" fill="#3b82f6" />
                    <Bar dataKey="governance" name="Governance" fill="#8b5cf6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Key Issues */}
          {category_breakdown && (
            <div className="dashboard-card mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Key Material Issues for {company.sector}</h3>
              <div className="grid md:grid-cols-3 gap-6">
                <div>
                  <h4 className="font-medium text-green-600 mb-3 flex items-center gap-2">
                    <Leaf className="w-4 h-4" />
                    Environmental
                  </h4>
                  <ul className="space-y-2">
                    {category_breakdown.environmental?.key_issues?.map((issue: string, i: number) => (
                      <li key={i} className="text-sm text-gray-600 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                        {issue}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-blue-600 mb-3 flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Social
                  </h4>
                  <ul className="space-y-2">
                    {category_breakdown.social?.key_issues?.map((issue: string, i: number) => (
                      <li key={i} className="text-sm text-gray-600 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                        {issue}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium text-purple-600 mb-3 flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    Governance
                  </h4>
                  <ul className="space-y-2">
                    {category_breakdown.governance?.key_issues?.map((issue: string, i: number) => (
                      <li key={i} className="text-sm text-gray-600 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-purple-500 rounded-full"></span>
                        {issue}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Top Performers */}
          {benchmark?.top_performers && (
            <div className="dashboard-card">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Top Performers in {company.sector}</h3>
              <div className="space-y-3">
                {benchmark.top_performers.map((performer: any, index: number) => (
                  <div 
                    key={performer.company_id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 bg-primary text-white rounded-full flex items-center justify-center text-sm font-medium">
                        {index + 1}
                      </span>
                      <span className="font-medium text-gray-900">{performer.company_name}</span>
                    </div>
                    <span className="text-lg font-bold text-primary">{performer.score}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}