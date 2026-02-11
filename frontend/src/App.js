import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import './App.css';

const API_BASE = 'http://localhost:5000/api';

function App() {
  const [portfolioData, setPortfolioData] = useState(null);
  const [marketData, setMarketData] = useState({});
  const [nlpQuery, setNlpQuery] = useState('');
  const [nlpResponse, setNlpResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [error, setError] = useState(null);

  // Fetch initial data
  useEffect(() => {
    fetchPortfolioData();
    fetchMarketData();
    
    // Refresh market data every 30 seconds
    const interval = setInterval(fetchMarketData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchPortfolioData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.get(`${API_BASE}/portfolio/analyze`);
      setPortfolioData(response.data.data);
    } catch (error) {
      console.error('Error fetching portfolio data:', error);
      setError('Failed to fetch portfolio data. Make sure backend is running.');
    }
    setLoading(false);
  };

  const fetchMarketData = async () => {
    try {
      const response = await axios.get(`${API_BASE}/market/data`);
      setMarketData(response.data.data);
    } catch (error) {
      console.error('Error fetching market data:', error);
    }
  };

  const handleNlpQuery = async () => {
    if (!nlpQuery.trim()) return;
    
    setLoading(true);
    setError(null);
    try {
      const response = await axios.post(`${API_BASE}/portfolio/nlp`, {
        query: nlpQuery
      });
      setNlpResponse(response.data.data);
      setNlpQuery('');
    } catch (error) {
      console.error('Error processing NLP query:', error);
      setError('Failed to process query. Please try again.');
    }
    setLoading(false);
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };

  const formatPercent = (value) => {
    return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
  };

  const getColorForValue = (value, isPercent = false) => {
    if (isPercent) {
      return value >= 0 ? 'success' : 'danger';
    }
    return value >= 0 ? 'text-success' : 'text-danger';
  };

  if (loading && !portfolioData) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="text-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3">Loading Portfolio Intelligence Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid p-0">
      {/* Header */}
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary">
        <div className="container">
          <a className="navbar-brand" href="#">
            <i className="fas fa-chart-line me-2"></i>
            Portfolio Intelligence
          </a>
          <div className="navbar-nav ms-auto">
            <span className="nav-link">
              <i className="fas fa-sync-alt me-2"></i>
              Last updated: {new Date().toLocaleTimeString()}
            </span>
          </div>
        </div>
      </nav>

      {error && (
        <div className="alert alert-danger m-3" role="alert">
          <i className="fas fa-exclamation-circle me-2"></i>
          {error}
          <button 
            className="btn btn-sm btn-outline-danger ms-3"
            onClick={fetchPortfolioData}
          >
            Retry
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="container-fluid mt-3">
        <div className="row">
          {/* Sidebar */}
          <div className="col-md-3 col-lg-2">
            <div className="card">
              <div className="card-header">
                <h5 className="mb-0">Navigation</h5>
              </div>
              <div className="list-group list-group-flush">
                <button
                  className={`list-group-item list-group-item-action ${activeTab === 'overview' ? 'active' : ''}`}
                  onClick={() => setActiveTab('overview')}
                >
                  <i className="fas fa-home me-2"></i> Overview
                </button>
                <button
                  className={`list-group-item list-group-item-action ${activeTab === 'portfolio' ? 'active' : ''}`}
                  onClick={() => setActiveTab('portfolio')}
                >
                  <i className="fas fa-chart-pie me-2"></i> Portfolio Analysis
                </button>
                <button
                  className={`list-group-item list-group-item-action ${activeTab === 'risk' ? 'active' : ''}`}
                  onClick={() => setActiveTab('risk')}
                >
                  <i className="fas fa-shield-alt me-2"></i> Risk Analysis
                </button>
                <button
                  className={`list-group-item list-group-item-action ${activeTab === 'market' ? 'active' : ''}`}
                  onClick={() => setActiveTab('market')}
                >
                  <i className="fas fa-chart-line me-2"></i> Market Data
                </button>
                <button
                  className={`list-group-item list-group-item-action ${activeTab === 'assistant' ? 'active' : ''}`}
                  onClick={() => setActiveTab('assistant')}
                >
                  <i className="fas fa-robot me-2"></i> AI Assistant
                </button>
                <button
                  className={`list-group-item list-group-item-action ${activeTab === 'reports' ? 'active' : ''}`}
                  onClick={() => setActiveTab('reports')}
                >
                  <i className="fas fa-file-alt me-2"></i> Reports
                </button>
              </div>
            </div>

            {/* Quick Stats */}
            {portfolioData && (
              <div className="card mt-3">
                <div className="card-header">
                  <h6 className="mb-0">Quick Stats</h6>
                </div>
                <div className="card-body">
                  <div className="mb-2">
                    <small className="text-muted">Portfolio Value</small>
                    <div className="fw-bold">{formatCurrency(portfolioData.portfolio_summary?.total_value)}</div>
                  </div>
                  <div className="mb-2">
                    <small className="text-muted">Total P&L</small>
                    <div className={`fw-bold ${getColorForValue(portfolioData.portfolio_summary?.total_profit_loss_pct, true)}`}>
                      {formatPercent(portfolioData.portfolio_summary?.total_profit_loss_pct)}
                    </div>
                  </div>
                  <div className="mb-2">
                    <small className="text-muted">Sharpe Ratio</small>
                    <div className="fw-bold">{portfolioData.risk_analysis?.sharpe_ratio || 'N/A'}</div>
                  </div>
                  <button 
                    className="btn btn-sm btn-outline-primary w-100"
                    onClick={fetchPortfolioData}
                    disabled={loading}
                  >
                    {loading ? 'Refreshing...' : 'Refresh Data'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Main Content Area */}
          <div className="col-md-9 col-lg-10">
            {/* Overview Tab */}
            {activeTab === 'overview' && portfolioData && (
              <div>
                <h2 className="mb-4">Portfolio Overview</h2>
                
                {/* Summary Cards */}
                <div className="row mb-4">
                  <div className="col-md-3 mb-3">
                    <div className="card bg-primary text-white">
                      <div className="card-body">
                        <h6 className="card-subtitle mb-2">Total Value</h6>
                        <h3 className="card-title">{formatCurrency(portfolioData.portfolio_summary.total_value)}</h3>
                        <small>Invested: {formatCurrency(portfolioData.portfolio_summary.total_cost)}</small>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-3 mb-3">
                    <div className={`card ${portfolioData.portfolio_summary.total_profit_loss >= 0 ? 'bg-success' : 'bg-danger'} text-white`}>
                      <div className="card-body">
                        <h6 className="card-subtitle mb-2">Total P&L</h6>
                        <h3 className="card-title">{formatCurrency(portfolioData.portfolio_summary.total_profit_loss)}</h3>
                        <small>{formatPercent(portfolioData.portfolio_summary.total_profit_loss_pct)}</small>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-3 mb-3">
                    <div className="card bg-info text-white">
                      <div className="card-body">
                        <h6 className="card-subtitle mb-2">Sharpe Ratio</h6>
                        <h3 className="card-title">{portfolioData.risk_analysis.sharpe_ratio}</h3>
                        <small>{portfolioData.risk_analysis.sharpe_ratio > 1 ? 'Good' : 'Needs improvement'}</small>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-3 mb-3">
                    <div className="card bg-warning text-white">
                      <div className="card-body">
                        <h6 className="card-subtitle mb-2">Volatility</h6>
                        <h3 className="card-title">{(portfolioData.risk_analysis.volatility * 100).toFixed(1)}%</h3>
                        <small>Annualized</small>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Charts Row */}
                <div className="row mb-4">
                  <div className="col-md-6 mb-3">
                    <div className="card">
                      <div className="card-header">
                        <h5 className="mb-0">Asset Allocation</h5>
                      </div>
                      <div className="card-body">
                        <div style={{ height: '300px' }}>
                          {portfolioData.asset_allocation.by_sector && (
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={Object.entries(portfolioData.asset_allocation.by_sector).map(([sector, data]) => ({
                                    name: sector,
                                    value: data.percentage
                                  }))}
                                  cx="50%"
                                  cy="50%"
                                  labelLine={false}
                                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                                  outerRadius={80}
                                  fill="#8884d8"
                                  dataKey="value"
                                >
                                  {Object.keys(portfolioData.asset_allocation.by_sector).map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'][index % 5]} />
                                  ))}
                                </Pie>
                                <Tooltip formatter={(value) => [`${value.toFixed(1)}%`, 'Percentage']} />
                                <Legend />
                              </PieChart>
                            </ResponsiveContainer>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-md-6 mb-3">
                    <div className="card">
                      <div className="card-header">
                        <h5 className="mb-0">Stock Performance</h5>
                      </div>
                      <div className="card-body">
                        <div style={{ height: '300px' }}>
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={portfolioData.portfolio_summary.holdings.map(holding => ({
                                symbol: holding.symbol,
                                return: holding.profit_loss_pct
                              }))}
                            >
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="symbol" />
                              <YAxis label={{ value: 'Return %', angle: -90, position: 'insideLeft' }} />
                              <Tooltip formatter={(value) => [`${parseFloat(value).toFixed(2)}%`, 'Return']} />
                              <Legend />
                              <Bar dataKey="return" fill="#8884d8" name="Return %" />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Holdings Table */}
                <div className="card">
                  <div className="card-header">
                    <h5 className="mb-0">Current Holdings</h5>
                  </div>
                  <div className="card-body p-0">
                    <div className="table-responsive">
                      <table className="table table-hover mb-0">
                        <thead className="table-light">
                          <tr>
                            <th>Symbol</th>
                            <th>Quantity</th>
                            <th>Avg Cost</th>
                            <th>Current Price</th>
                            <th>Value</th>
                            <th>P&L</th>
                            <th>Return %</th>
                          </tr>
                        </thead>
                        <tbody>
                          {portfolioData.portfolio_summary.holdings.map((holding, index) => (
                            <tr key={index}>
                              <td>
                                <strong>{holding.symbol}</strong>
                              </td>
                              <td>{holding.quantity}</td>
                              <td>{formatCurrency(holding.purchase_price)}</td>
                              <td>{formatCurrency(holding.current_price)}</td>
                              <td>{formatCurrency(holding.value)}</td>
                              <td className={getColorForValue(holding.profit_loss)}>
                                {formatCurrency(holding.profit_loss)}
                              </td>
                              <td className={getColorForValue(holding.profit_loss_pct, true)}>
                                {formatPercent(holding.profit_loss_pct)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="table-light">
                          <tr>
                            <td colSpan="4" className="text-end"><strong>Total</strong></td>
                            <td><strong>{formatCurrency(portfolioData.portfolio_summary.total_value)}</strong></td>
                            <td className={getColorForValue(portfolioData.portfolio_summary.total_profit_loss)}>
                              <strong>{formatCurrency(portfolioData.portfolio_summary.total_profit_loss)}</strong>
                            </td>
                            <td className={getColorForValue(portfolioData.portfolio_summary.total_profit_loss_pct, true)}>
                              <strong>{formatPercent(portfolioData.portfolio_summary.total_profit_loss_pct)}</strong>
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Portfolio Analysis Tab */}
            {activeTab === 'portfolio' && portfolioData && (
              <div>
                <h2 className="mb-4">Portfolio Analysis</h2>
                
                <div className="row">
                  <div className="col-md-6 mb-3">
                    <div className="card">
                      <div className="card-header">
                        <h5 className="mb-0">Detailed Asset Allocation</h5>
                      </div>
                      <div className="card-body">
                        <div className="mb-4">
                          <h6>By Sector:</h6>
                          {portfolioData.asset_allocation.by_sector && Object.entries(portfolioData.asset_allocation.by_sector).map(([sector, data], index) => (
                            <div key={sector} className="mb-2">
                              <div className="d-flex justify-content-between">
                                <span>{sector}</span>
                                <span>{data.percentage.toFixed(1)}%</span>
                              </div>
                              <div className="progress" style={{ height: '10px' }}>
                                <div 
                                  className="progress-bar" 
                                  role="progressbar" 
                                  style={{ 
                                    width: `${data.percentage}%`,
                                    backgroundColor: ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'][index % 5]
                                  }}
                                ></div>
                              </div>
                              <small className="text-muted">
                                Stocks: {data.stocks?.join(', ')} | Value: {formatCurrency(data.value)}
                              </small>
                            </div>
                          ))}
                        </div>
                        
                        <div>
                          <h6>By Stock:</h6>
                          {portfolioData.asset_allocation.by_stock && Object.entries(portfolioData.asset_allocation.by_stock).map(([stock, data]) => (
                            <div key={stock} className="d-flex justify-content-between mb-1">
                              <span>{stock}</span>
                              <span>{data.percentage.toFixed(1)}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-md-6 mb-3">
                    <div className="card">
                      <div className="card-header">
                        <h5 className="mb-0">Recommendations</h5>
                      </div>
                      <div className="card-body">
                        {portfolioData.recommendations && portfolioData.recommendations.length > 0 ? (
                          portfolioData.recommendations.map((rec, index) => (
                            <div 
                              key={index} 
                              className={`alert alert-${rec.type === 'warning' ? 'warning' : rec.type === 'success' ? 'success' : 'info'} mb-3`}
                            >
                              <div className="d-flex">
                                <div className="me-3">
                                  {rec.type === 'warning' && <i className="fas fa-exclamation-triangle"></i>}
                                  {rec.type === 'success' && <i className="fas fa-check-circle"></i>}
                                  {rec.type === 'info' && <i className="fas fa-info-circle"></i>}
                                </div>
                                <div>
                                  <h6 className="alert-heading">{rec.title}</h6>
                                  <p className="mb-1">{rec.message}</p>
                                  <small className="text-muted">Action: {rec.action}</small>
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="alert alert-info">
                            <i className="fas fa-info-circle me-2"></i>
                            No specific recommendations at this time.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Risk Analysis Tab */}
            {activeTab === 'risk' && portfolioData && (
              <div>
                <h2 className="mb-4">Risk Analysis</h2>
                
                <div className="row">
                  <div className="col-md-6 mb-3">
                    <div className="card">
                      <div className="card-header">
                        <h5 className="mb-0">Risk Metrics</h5>
                      </div>
                      <div className="card-body">
                        <div className="row">
                          {Object.entries(portfolioData.risk_analysis).map(([metric, value]) => (
                            <div key={metric} className="col-md-6 mb-3">
                              <div className="card">
                                <div className="card-body">
                                  <h6 className="card-subtitle mb-2 text-muted">
                                    {metric.replace('_', ' ').toUpperCase()}
                                  </h6>
                                  <h3 className="card-title">
                                    {typeof value === 'number' ? value.toFixed(3) : value}
                                  </h3>
                                  <small className="text-muted">
                                    {metric === 'sharpe_ratio' && '>1.0 is good, >2.0 is excellent'}
                                    {metric === 'volatility' && 'Annual standard deviation'}
                                    {metric === 'max_drawdown' && 'Maximum loss from peak'}
                                    {metric === 'beta' && 'Market sensitivity (1 = market)'}
                                    {metric === 'sortino_ratio' && 'Downside risk adjusted return'}
                                  </small>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-md-6 mb-3">
                    <div className="card">
                      <div className="card-header">
                        <h5 className="mb-0">Risk Interpretation</h5>
                      </div>
                      <div className="card-body">
                        <div className="alert alert-info">
                          <h6><i className="fas fa-lightbulb me-2"></i>How to Interpret Your Risk Metrics:</h6>
                          <ul className="mb-0">
                            <li><strong>Sharpe Ratio ({portfolioData.risk_analysis.sharpe_ratio}):</strong> 
                              {portfolioData.risk_analysis.sharpe_ratio > 1.5 
                                ? ' Excellent risk-adjusted returns'
                                : portfolioData.risk_analysis.sharpe_ratio > 1 
                                ? ' Good risk-adjusted returns'
                                : ' Consider improving risk-adjusted returns'}
                            </li>
                            <li><strong>Volatility ({(portfolioData.risk_analysis.volatility * 100).toFixed(1)}%):</strong> 
                              {portfolioData.risk_analysis.volatility < 0.15 
                                ? ' Low volatility portfolio'
                                : portfolioData.risk_analysis.volatility < 0.25 
                                ? ' Moderate volatility'
                                : ' High volatility portfolio'}
                            </li>
                            <li><strong>Max Drawdown ({portfolioData.risk_analysis.max_drawdown}):</strong> 
                              {portfolioData.risk_analysis.max_drawdown > -0.15 
                                ? ' Good downside protection'
                                : portfolioData.risk_analysis.max_drawdown > -0.25 
                                ? ' Moderate downside risk'
                                : ' High downside risk'}
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Market Data Tab */}
            {activeTab === 'market' && (
              <div>
                <h2 className="mb-4">Live Market Data</h2>
                
                <div className="row">
                  {Object.entries(marketData).map(([symbol, data]) => (
                    <div key={symbol} className="col-md-4 col-lg-3 mb-3">
                      <div className="card">
                        <div className="card-body">
                          <div className="d-flex justify-content-between align-items-start">
                            <div>
                              <h5 className="card-title mb-0">{symbol}</h5>
                              <small className="text-muted">Last Updated: {new Date(data.timestamp).toLocaleTimeString()}</small>
                            </div>
                            <span className={`badge ${data.change >= 0 ? 'bg-success' : 'bg-danger'}`}>
                              {data.change >= 0 ? '+' : ''}{data.change}
                            </span>
                          </div>
                          <div className="mt-3">
                            <div className="d-flex justify-content-between">
                              <span>Price:</span>
                              <strong>{formatCurrency(data.price)}</strong>
                            </div>
                            <div className="d-flex justify-content-between">
                              <span>Change:</span>
                              <strong className={data.change_percent >= 0 ? 'text-success' : 'text-danger'}>
                                {data.change_percent >= 0 ? '+' : ''}{data.change_percent}%
                              </strong>
                            </div>
                            <div className="d-flex justify-content-between">
                              <span>Open:</span>
                              <span>{formatCurrency(data.open)}</span>
                            </div>
                            <div className="d-flex justify-content-between">
                              <span>Volume:</span>
                              <span>{data.volume.toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* AI Assistant Tab */}
            {activeTab === 'assistant' && (
              <div>
                <h2 className="mb-4">AI Portfolio Assistant</h2>
                
                <div className="row">
                  <div className="col-md-8 mb-3">
                    <div className="card">
                      <div className="card-header">
                        <h5 className="mb-0">
                          <i className="fas fa-robot me-2"></i>
                          Ask me anything about your portfolio
                        </h5>
                      </div>
                      <div className="card-body">
                        <div className="input-group mb-3">
                          <input
                            type="text"
                            className="form-control"
                            placeholder="Example: How risky is my portfolio? What is my best performing stock?"
                            value={nlpQuery}
                            onChange={(e) => setNlpQuery(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && handleNlpQuery()}
                          />
                          <button 
                            className="btn btn-primary"
                            onClick={handleNlpQuery}
                            disabled={loading || !nlpQuery.trim()}
                          >
                            {loading ? 'Thinking...' : 'Ask'}
                          </button>
                        </div>

                        {nlpResponse && (
                          <div className="alert alert-info">
                            <div className="d-flex">
                              <div className="me-3">
                                <i className="fas fa-robot fa-2x"></i>
                              </div>
                              <div>
                                <h5>Query: "{nlpResponse.query}"</h5>
                                <p className="mb-0">{nlpResponse.response}</p>
                                
                                {nlpResponse.data && Object.keys(nlpResponse.data).length > 0 && (
                                  <div className="mt-3">
                                    <button 
                                      className="btn btn-sm btn-outline-info"
                                      type="button"
                                      data-bs-toggle="collapse"
                                      data-bs-target="#responseData"
                                    >
                                      View Detailed Data
                                    </button>
                                    <div className="collapse mt-2" id="responseData">
                                      <pre className="bg-light p-3 rounded">
                                        {JSON.stringify(nlpResponse.data, null, 2)}
                                      </pre>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="mt-4">
                          <h6>Try asking:</h6>
                          <div className="d-flex flex-wrap gap-2">
                            {[
                              "How risky is my portfolio?",
                              "What is my best performing stock?",
                              "Show me my asset allocation",
                              "Should I buy more AAPL?",
                              "What is my portfolio value?",
                              "Tell me about market conditions",
                              "How diversified am I?"
                            ].map((example, index) => (
                              <button
                                key={index}
                                className="btn btn-outline-secondary btn-sm"
                                onClick={() => {
                                  setNlpQuery(example);
                                  setTimeout(handleNlpQuery, 100);
                                }}
                              >
                                {example}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="col-md-4 mb-3">
                    <div className="card">
                      <div className="card-header">
                        <h5 className="mb-0">Assistant Capabilities</h5>
                      </div>
                      <div className="card-body">
                        <ul className="list-group list-group-flush">
                          <li className="list-group-item">
                            <i className="fas fa-check-circle text-success me-2"></i>
                            Portfolio risk analysis
                          </li>
                          <li className="list-group-item">
                            <i className="fas fa-check-circle text-success me-2"></i>
                            Performance tracking
                          </li>
                          <li className="list-group-item">
                            <i className="fas fa-check-circle text-success me-2"></i>
                            Asset allocation review
                          </li>
                          <li className="list-group-item">
                            <i className="fas fa-check-circle text-success me-2"></i>
                            Investment recommendations
                          </li>
                          <li className="list-group-item">
                            <i className="fas fa-check-circle text-success me-2"></i>
                            Market data queries
                          </li>
                          <li className="list-group-item">
                            <i className="fas fa-check-circle text-success me-2"></i>
                            Portfolio comparison
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Reports Tab */}
            {activeTab === 'reports' && (
              <div>
                <h2 className="mb-4">Portfolio Reports</h2>
                
                <div className="row">
                  <div className="col-md-4 mb-3">
                    <div className="card text-center h-100">
                      <div className="card-body">
                        <i className="fas fa-file-alt fa-3x text-primary mb-3"></i>
                        <h5 className="card-title">Summary Report</h5>
                        <p className="card-text">Overview of portfolio performance and key metrics</p>
                        <button 
                          className="btn btn-primary"
                          onClick={async () => {
                            try {
                              const response = await axios.get(`${API_BASE}/reports/summary`);
                              alert('Summary Report Generated!\n\n' + 
                                JSON.stringify(response.data.data, null, 2));
                            } catch (error) {
                              console.error('Error generating report:', error);
                              alert('Failed to generate report');
                            }
                          }}
                        >
                          Generate
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="col-md-4 mb-3">
                    <div className="card text-center h-100">
                      <div className="card-body">
                        <i className="fas fa-chart-bar fa-3x text-success mb-3"></i>
                        <h5 className="card-title">Performance Report</h5>
                        <p className="card-text">Detailed performance analysis and charts</p>
                        <button className="btn btn-success">Coming Soon</button>
                      </div>
                    </div>
                  </div>

                  <div className="col-md-4 mb-3">
                    <div className="card text-center h-100">
                      <div className="card-body">
                        <i className="fas fa-shield-alt fa-3x text-warning mb-3"></i>
                        <h5 className="card-title">Risk Report</h5>
                        <p className="card-text">Comprehensive risk analysis and metrics</p>
                        <button className="btn btn-warning">Coming Soon</button>
                      </div>
                    </div>
                  </div>
                </div>

                {portfolioData && (
                  <div className="card mt-4">
                    <div className="card-header">
                      <h5 className="mb-0">Recent Recommendations</h5>
                    </div>
                    <div className="card-body">
                      <div className="table-responsive">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>Type</th>
                              <th>Title</th>
                              <th>Message</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {portfolioData.recommendations && portfolioData.recommendations.map((rec, index) => (
                              <tr key={index}>
                                <td>
                                  <span className={`badge bg-${rec.type === 'warning' ? 'warning' : rec.type === 'success' ? 'success' : 'info'}`}>
                                    {rec.type}
                                  </span>
                                </td>
                                <td>{rec.title}</td>
                                <td>{rec.message}</td>
                                <td>{rec.action}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-dark text-white mt-5 py-3">
        <div className="container">
          <div className="row">
            <div className="col-md-6">
              <h5>Portfolio Intelligence</h5>
              <p className="mb-0">Real-time portfolio analysis and risk management</p>
            </div>
            <div className="col-md-6 text-md-end">
              <small>
                Data Source: Yahoo Finance | 
                Last Update: {new Date().toLocaleString()} | 
                Version: 1.0.0
              </small>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;