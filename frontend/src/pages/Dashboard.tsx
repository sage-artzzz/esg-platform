import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import api from '../services/api'
import {
  LayoutDashboard,
  Building2,
  FileText,
  Leaf,
  BarChart3,
  TrendingUp,
  TrendingDown,
  Users,
  Award,
  ArrowRight,
  Loader2,
} from 'lucide-react'

interface DashboardData {
  company?: any
  latestScore?: any
  carbonTrend?: any[]
  netZeroProgress?: any
  watchlist?: any[]
  stats?: any
}

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState<DashboardData>({})
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [user?.role])

  const fetchDashboardData = async () => {
    try {
      const dashboardData: DashboardData = {}

      if (user?.role === 'company_admin') {
        // Fetch company data
        try {
          dashboardData.company = await api.getMyCompany()
          if (dashboardData.company) {
            // Fetch latest score
            try {
              dashboardData.latestScore = await api.getLatestScore(dashboardData.company.id)
            } catch (e) {
              console.log('No score available')
            }
            // Fetch carbon trend
            try {
              dashboardData.carbonTrend = await api.getCarbonTrend(dashboardData.company.id)
            } catch (e) {
              console.log('No carbon data available')
            }
            // Fetch net zero progress
            try {
              dashboardData.netZeroProgress = await api.getNetZeroProgress(dashboardData.company.id)
            } catch (e) {
              console.log('No net zero progress available')
            }
          }
        } catch (e) {
          console.log('No company found')
        }
      } else if (user?.role === 'investor') {
        // Fetch watchlist
        try {
          dashboardData.watchlist = await api.getWatchlist()
        } catch (e) {
          console.log('No watchlist available')
        }
        // Fetch recommendations
        try {
          const recs = await api.getRecommendations()
          dashboardData.stats = recs
        } catch (e) {
          console.log('No recommendations available')
        }
      } else if (user?.role === 'platform_admin') {
        // Fetch admin stats
        try {
          dashboardData.stats = await api.getDashboardStats()
        } catch (e) {
          console.log('No admin stats available')
        }
      }

      setData(dashboardData)
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  const renderCompanyAdminDashboard = () => (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="heading-2 text-gray-900">
            Welcome back, {user?.first_name}
          </h1>
          <p className="text-gray-600 mt-1">
            Here's what's happening with your ESG performance
          </p>
        </div>
        {!data.company && (
          <Link to="/company" className="btn-primary">
            Set Up Company
          </Link>
        )}
      </div>

      {data.company ? (
        <>
          {/* Quick Stats */}
          <div className="grid md:grid-cols-4 gap-6">
            <div className="dashboard-card">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-primary-light rounded-xl flex items-center justify-center">
                  <BarChart3 className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <div className="metric-value">
                    {data.latestScore?.overall_score || 'N/A'}
                  </div>
                  <div className="metric-label">Overall ESG Score</div>
                </div>
              </div>
            </div>

            <div className="dashboard-card">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                  <Leaf className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <div className="metric-value">
                    {data.latestScore?.environmental_score || 'N/A'}
                  </div>
                  <div className="metric-label">Environmental</div>
                </div>
              </div>
            </div>

            <div className="dashboard-card">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <div className="metric-value">
                    {data.latestScore?.social_score || 'N/A'}
                  </div>
                  <div className="metric-label">Social</div>
                </div>
              </div>
            </div>

            <div className="dashboard-card">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                  <Award className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <div className="metric-value">
                    {data.latestScore?.governance_score || 'N/A'}
                  </div>
                  <div className="metric-label">Governance</div>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content Grid */}
          <div className="grid lg:grid-cols-3 gap-8">
            {/* ESG Score Card */}
            <div className="lg:col-span-2 dashboard-card">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">ESG Performance</h3>
                <Link to="/scorecard" className="text-primary hover:text-primary-dark text-sm flex items-center gap-1">
                  View Details <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              
              {data.latestScore ? (
                <div className="space-y-6">
                  <div className="flex items-center gap-8">
                    <div className="text-center">
                      <div className="text-5xl font-bold text-primary">
                        {data.latestScore.overall_score}
                      </div>
                      <div className="text-sm text-gray-500 mt-1">Overall Score</div>
                    </div>
                    <div className="flex-1 space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-600">Environmental</span>
                          <span className="font-medium">{data.latestScore.environmental_score}</span>
                        </div>
                        <div className="progress-bar">
                          <div 
                            className="progress-fill bg-green-500" 
                            style={{ width: `${data.latestScore.environmental_score}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-600">Social</span>
                          <span className="font-medium">{data.latestScore.social_score}</span>
                        </div>
                        <div className="progress-bar">
                          <div 
                            className="progress-fill bg-blue-500" 
                            style={{ width: `${data.latestScore.social_score}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-gray-600">Governance</span>
                          <span className="font-medium">{data.latestScore.governance_score}</span>
                        </div>
                        <div className="progress-bar">
                          <div 
                            className="progress-fill bg-purple-500" 
                            style={{ width: `${data.latestScore.governance_score}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {data.latestScore.overall_percentile && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                      <TrendingUp className="w-4 h-4 text-green-500" />
                      You rank in the {data.latestScore.overall_percentile}th percentile among peers
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p>No ESG score available yet.</p>
                  <Link to="/esg-data" className="text-primary hover:underline mt-2 inline-block">
                    Submit ESG data to get scored
                  </Link>
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="dashboard-card">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Quick Actions</h3>
              <div className="space-y-3">
                <Link
                  to="/esg-data"
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="w-10 h-10 bg-primary-light rounded-lg flex items-center justify-center">
                    <FileText className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">Update ESG Data</div>
                    <div className="text-sm text-gray-500">Submit latest metrics</div>
                  </div>
                </Link>
                <Link
                  to="/carbon"
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <Leaf className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">Track Carbon</div>
                    <div className="text-sm text-gray-500">Monitor emissions</div>
                  </div>
                </Link>
                <Link
                  to="/scorecard"
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <BarChart3 className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">View Scorecard</div>
                    <div className="text-sm text-gray-500">Detailed analysis</div>
                  </div>
                </Link>
              </div>
            </div>
          </div>

          {/* Carbon Tracking Preview */}
          {data.netZeroProgress && (
            <div className="dashboard-card">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">Net Zero Progress</h3>
                <Link to="/carbon" className="text-primary hover:text-primary-dark text-sm flex items-center gap-1">
                  View Details <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              
              <div className="grid md:grid-cols-4 gap-6">
                <div>
                  <div className="text-sm text-gray-500 mb-1">Current Emissions</div>
                  <div className="text-2xl font-bold text-gray-900">
                    {data.netZeroProgress.current_year_emissions.toLocaleString()} tons
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Target Year</div>
                  <div className="text-2xl font-bold text-gray-900">
                    {data.netZeroProgress.net_zero_target_year || 'Not set'}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Reduction</div>
                  <div className={`text-2xl font-bold ${
                    (data.netZeroProgress.reduction_percent || 0) > 0 ? 'text-green-600' : 'text-red-500'
                  }`}>
                    {data.netZeroProgress.reduction_percent?.toFixed(1) || 0}%
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-500 mb-1">Status</div>
                  <div className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
                    data.netZeroProgress.on_track 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {data.netZeroProgress.on_track ? 'On Track' : 'Needs Attention'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="dashboard-card text-center py-12">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Set Up Your Company</h3>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            Complete your company profile to start tracking ESG performance and get your sustainability score.
          </p>
          <Link to="/company" className="btn-primary">
            Create Company Profile
          </Link>
        </div>
      )}
    </div>
  )

  const renderInvestorDashboard = () => (
    <div className="space-y-8">
      <div>
        <h1 className="heading-2 text-gray-900">
          Welcome back, {user?.first_name}
        </h1>
        <p className="text-gray-600 mt-1">
          Track and compare ESG performance across your portfolio
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid md:grid-cols-4 gap-6">
        <div className="dashboard-card">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-primary-light rounded-xl flex items-center justify-center">
              <Building2 className="w-6 h-6 text-primary" />
            </div>
            <div>
              <div className="metric-value">{data.watchlist?.length || 0}</div>
              <div className="metric-label">Watchlist Companies</div>
            </div>
          </div>
        </div>

        <div className="dashboard-card">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <div className="metric-value">
                {data.stats?.recommendations?.length || 0}
              </div>
              <div className="metric-label">Recommendations</div>
            </div>
          </div>
        </div>
      </div>

      {/* Watchlist */}
      <div className="dashboard-card">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">Your Watchlist</h3>
          <Link to="/investor" className="text-primary hover:text-primary-dark text-sm flex items-center gap-1">
            Manage <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        
        {data.watchlist && data.watchlist.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Sector</th>
                  <th>ESG Score</th>
                  <th>Added</th>
                </tr>
              </thead>
              <tbody>
                {data.watchlist.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Link to={`/scorecard/${item.company_id}`} className="font-medium text-primary hover:underline">
                        {item.company_name}
                      </Link>
                    </td>
                    <td>{item.sector}</td>
                    <td>
                      {item.latest_score ? (
                        <span className={`font-semibold ${
                          item.latest_score >= 70 ? 'text-green-600' :
                          item.latest_score >= 50 ? 'text-yellow-600' :
                          'text-red-500'
                        }`}>
                          {item.latest_score}
                        </span>
                      ) : (
                        <span className="text-gray-400">N/A</span>
                      )}
                    </td>
                    <td className="text-gray-500">
                      {new Date(item.added_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <p>Your watchlist is empty.</p>
            <Link to="/investor" className="text-primary hover:underline mt-2 inline-block">
              Browse companies to add
            </Link>
          </div>
        )}
      </div>

      {/* Recommendations */}
      {data.stats?.recommendations && data.stats.recommendations.length > 0 && (
        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Recommended for You</h3>
            <Link to="/investor" className="text-primary hover:text-primary-dark text-sm flex items-center gap-1">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          
          <div className="grid md:grid-cols-3 gap-4">
            {data.stats.recommendations.slice(0, 3).map((rec: any) => (
              <div key={rec.company_id} className="p-4 border border-gray-100 rounded-lg hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900">{rec.company_name}</h4>
                  <span className="text-lg font-bold text-primary">{rec.esg_score}</span>
                </div>
                <p className="text-sm text-gray-500 mb-2">{rec.sector}</p>
                <p className="text-xs text-gray-400">{rec.match_reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )

  const renderAdminDashboard = () => (
    <div className="space-y-8">
      <div>
        <h1 className="heading-2 text-gray-900">
          Admin Dashboard
        </h1>
        <p className="text-gray-600 mt-1">
          Platform overview and management
        </p>
      </div>

      {data.stats && (
        <>
          {/* Stats Grid */}
          <div className="grid md:grid-cols-4 gap-6">
            <div className="dashboard-card">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <div className="metric-value">{data.stats.total_users}</div>
                  <div className="metric-label">Total Users</div>
                </div>
              </div>
            </div>

            <div className="dashboard-card">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-primary-light rounded-xl flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <div className="metric-value">{data.stats.total_companies}</div>
                  <div className="metric-label">Companies</div>
                </div>
              </div>
            </div>

            <div className="dashboard-card">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                  <FileText className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <div className="metric-value">{data.stats.total_esg_data_points}</div>
                  <div className="metric-label">ESG Data Points</div>
                </div>
              </div>
            </div>

            <div className="dashboard-card">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-yellow-600" />
                </div>
                <div>
                  <div className="metric-value">{data.stats.pending_verifications}</div>
                  <div className="metric-label">Pending Verifications</div>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Scores */}
          <div className="dashboard-card">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Recent Scores</h3>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Score</th>
                    <th>Calculated</th>
                  </tr>
                </thead>
                <tbody>
                  {data.stats.recent_scores?.map((score: any, index: number) => (
                    <tr key={index}>
                      <td>
                        <Link to={`/scorecard/${score.company_id}`} className="font-medium text-primary hover:underline">
                          {score.company_name}
                        </Link>
                      </td>
                      <td>
                        <span className={`font-semibold ${
                          score.score >= 70 ? 'text-green-600' :
                          score.score >= 50 ? 'text-yellow-600' :
                          'text-red-500'
                        }`}>
                          {score.score}
                        </span>
                      </td>
                      <td className="text-gray-500">
                        {new Date(score.calculated_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* User Growth */}
          <div className="dashboard-card">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">User Growth</h3>
            <div className="flex items-end gap-4 h-32">
              {data.stats.user_growth?.map((month: any, index: number) => (
                <div key={index} className="flex-1 flex flex-col items-center gap-2">
                  <div 
                    className="w-full bg-primary rounded-t-lg transition-all duration-500"
                    style={{ 
                      height: `${Math.max((month.new_users / Math.max(...data.stats.user_growth.map((m: any) => m.new_users))) * 100, 10)}%`,
                      minHeight: '20px'
                    }}
                  />
                  <span className="text-xs text-gray-500">{month.month}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )

  return (
    <div className="section bg-gray-50">
      <div className="container">
        {user?.role === 'company_admin' && renderCompanyAdminDashboard()}
        {user?.role === 'investor' && renderInvestorDashboard()}
        {user?.role === 'platform_admin' && renderAdminDashboard()}
      </div>
    </div>
  )
}