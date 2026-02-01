import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  Leaf,
  TrendingUp,
  Shield,
  BarChart3,
  Globe,
  Users,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'

export default function Home() {
  const { isAuthenticated } = useAuth()

  const features = [
    {
      icon: Leaf,
      title: 'Environmental Metrics',
      description: 'Track carbon emissions, energy usage, water consumption, and waste management with precision.',
    },
    {
      icon: Users,
      title: 'Social Impact',
      description: 'Monitor diversity, employee wellbeing, community investment, and labor practices.',
    },
    {
      icon: Shield,
      title: 'Governance',
      description: 'Evaluate board composition, ethics compliance, and transparency measures.',
    },
  ]

  const stats = [
    { value: '30%', label: 'Efficiency Increase' },
    { value: '50%', label: 'Cost Reduction' },
    { value: '2x', label: 'Reporting Speed' },
    { value: '500+', label: 'Companies Tracked' },
  ]

  const testimonials = [
    {
      quote: "ESG ScoreHub transformed how we approach sustainability. The insights are invaluable.",
      author: "Sarah Chen",
      role: "CSO, TechCorp Inc.",
    },
    {
      quote: "The peer benchmarking feature helped us identify areas for improvement we never considered.",
      author: "Michael Roberts",
      role: "VP Sustainability, GreenEnergy Co.",
    },
    {
      quote: "Finally, an ESG platform that speaks the language of finance and sustainability equally.",
      author: "Emily Watson",
      role: "Portfolio Manager, InvestGreen Capital",
    },
  ]

  return (
    <div className="overflow-hidden">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-gray-50 to-primary-light/30 pt-20 pb-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full">
                <span className="w-2 h-2 bg-primary rounded-full animate-pulse"></span>
                <span className="text-sm font-medium text-primary">Now with AI-powered insights</span>
              </div>
              
              <h1 className="heading-1 text-gray-900">
                Drive Performance Through{' '}
                <span className="gradient-text">Sustainability</span>
              </h1>
              
              <p className="body-large max-w-xl">
                Unlock the power of ESG data. Track, analyze, and optimize your environmental, 
                social, and governance impact with AI-driven insights.
              </p>
              
              <div className="flex flex-wrap gap-4">
                {isAuthenticated ? (
                  <Link to="/dashboard" className="btn-primary flex items-center gap-2">
                    Go to Dashboard
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <>
                    <Link to="/register" className="btn-primary flex items-center gap-2">
                      Start Your Journey
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <Link to="/login" className="btn-secondary">
                      Sign In
                    </Link>
                  </>
                )}
              </div>
              
              <div className="flex items-center gap-6 text-sm text-gray-500">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  GRI Aligned
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  SASB Compliant
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  TCFD Ready
                </div>
              </div>
            </div>
            
            <div className="relative">
              <div className="relative bg-white rounded-2xl shadow-2xl p-6 animate-float">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-semibold text-gray-900">ESG Performance Dashboard</h3>
                  <span className="text-sm text-gray-500">2024</span>
                </div>
                
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="text-center p-4 bg-primary-light rounded-xl">
                    <div className="text-2xl font-bold text-primary">78</div>
                    <div className="text-xs text-gray-600">Environmental</div>
                  </div>
                  <div className="text-center p-4 bg-yellow-50 rounded-xl">
                    <div className="text-2xl font-bold text-yellow-600">65</div>
                    <div className="text-xs text-gray-600">Social</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-xl">
                    <div className="text-2xl font-bold text-green-600">82</div>
                    <div className="text-xs text-gray-600">Governance</div>
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Overall ESG Score</span>
                    <span className="font-semibold text-gray-900">75/100</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: '75%' }}></div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>Peer Average: 68</span>
                    <span>Percentile: 72nd</span>
                  </div>
                </div>
              </div>
              
              {/* Decorative elements */}
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-primary/10 rounded-full blur-2xl"></div>
              <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-primary/10 rounded-full blur-2xl"></div>
            </div>
          </div>
        </div>
        
        {/* Background decoration */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl"></div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl md:text-5xl font-bold text-primary mb-2">{stat.value}</div>
                <div className="text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="heading-2 text-gray-900 mb-4">The ESG Engine</h2>
            <p className="body-large max-w-2xl mx-auto">
              Our comprehensive platform covers all aspects of ESG management, 
              from data collection to actionable insights.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-white rounded-2xl p-8 shadow-sm card-hover border border-gray-100"
              >
                <div className="w-14 h-14 bg-primary-light rounded-xl flex items-center justify-center mb-6">
                  <feature.icon className="w-7 h-7 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="heading-2 text-gray-900 mb-4">How It Works</h2>
            <p className="body-large max-w-2xl mx-auto">
              Get started with ESG ScoreHub in three simple steps
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Input Your Data',
                description: 'Enter your ESG metrics through our intuitive forms. Support for GRI, SASB, and TCFD frameworks.',
              },
              {
                step: '02',
                title: 'Get Your Score',
                description: 'Our AI-powered engine calculates your ESG score with sector-specific materiality weights.',
              },
              {
                step: '03',
                title: 'Compare & Improve',
                description: 'Benchmark against peers, identify gaps, and track your progress over time.',
              },
            ].map((item, index) => (
              <div key={index} className="relative">
                <div className="text-6xl font-bold text-primary/10 mb-4">{item.step}</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">{item.title}</h3>
                <p className="text-gray-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="heading-2 mb-4">Trusted by Industry Leaders</h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              See what our customers have to say about their experience with ESG ScoreHub
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <div key={index} className="bg-gray-800 rounded-2xl p-8">
                <div className="flex gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} className="w-5 h-5 text-yellow-400 fill-current" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                <p className="text-gray-300 mb-6">"{testimonial.quote}"</p>
                <div>
                  <div className="font-semibold">{testimonial.author}</div>
                  <div className="text-sm text-gray-500">{testimonial.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-primary">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="heading-2 text-white mb-6">
            Ready to Transform Your ESG Strategy?
          </h2>
          <p className="text-white/80 text-lg mb-8 max-w-2xl mx-auto">
            Join hundreds of companies already using ESG ScoreHub to drive 
            sustainable performance and create long-term value.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="bg-white text-primary px-8 py-4 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="bg-white text-primary px-8 py-4 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
                >
                  Get Started Free
                </Link>
                <Link
                  to="/login"
                  className="bg-primary-dark text-white border-2 border-white/30 px-8 py-4 rounded-lg font-semibold hover:bg-primary-dark/80 transition-colors"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}