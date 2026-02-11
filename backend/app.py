from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime
import json
import threading

# Import modules
from .database import db, User, Portfolio, Holding
from .market_data import MarketDataStreamer
from .portfolio_analyzer import PortfolioAnalyzer
from .nlp_processor import NLPQueryProcessor
from .config import Config

app = Flask(__name__)
app.config.from_object(Config)
CORS(app)  # Enable CORS for frontend

# Initialize database
db.init_app(app)

# Initialize components
market_streamer = MarketDataStreamer()
nlp_processor = NLPQueryProcessor()

# Create tables
with app.app_context():
    db.create_all()

# Sample portfolio data
SAMPLE_PORTFOLIO = [
    {'symbol': 'AAPL', 'quantity': 10, 'purchase_price': 150.0, 'purchase_date': '2023-01-15'},
    {'symbol': 'MSFT', 'quantity': 5, 'purchase_price': 250.0, 'purchase_date': '2023-02-20'},
    {'symbol': 'GOOGL', 'quantity': 3, 'purchase_price': 120.0, 'purchase_date': '2023-03-10'},
    {'symbol': 'TSLA', 'quantity': 2, 'purchase_price': 200.0, 'purchase_date': '2023-04-05'},
    {'symbol': 'NVDA', 'quantity': 4, 'purchase_price': 180.0, 'purchase_date': '2023-05-12'},
]

# Store market data in memory (in production, use Redis)
market_data_cache = {}

def update_market_data():
    """Background thread to update market data"""
    global market_data_cache
    while True:
        try:
            market_data_cache = market_streamer.fetch_real_time_data()
            threading.Event().wait(30)  # Update every 30 seconds
        except Exception as e:
            print(f"Error updating market data: {e}")
            threading.Event().wait(60)  # Wait longer on error

# Start background thread
market_thread = threading.Thread(target=update_market_data, daemon=True)
market_thread.start()

@app.route('/')
def index():
    return jsonify({
        'message': 'Portfolio Intelligence API',
        'version': '1.0.0',
        'endpoints': {
            '/api/portfolio/analyze': 'Analyze portfolio (POST)',
            '/api/portfolio/nlp': 'Natural language queries (POST)',
            '/api/market/data': 'Get market data (GET)',
            '/api/risk/metrics': 'Get risk metrics (GET)',
            '/api/reports/summary': 'Generate summary report (GET)'
        }
    })

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.utcnow().isoformat(),
        'service': 'portfolio-intelligence-api'
    })

@app.route('/api/portfolio/analyze', methods=['POST', 'GET'])
def analyze_portfolio():
    """Analyze portfolio holdings"""
    try:
        if request.method == 'GET':
            # Use sample portfolio for GET requests
            holdings = SAMPLE_PORTFOLIO
        else:
            data = request.get_json()
            holdings = data.get('holdings', SAMPLE_PORTFOLIO)
        
        # Get current prices
        symbols = [h['symbol'] for h in holdings]
        current_prices = {}
        
        for symbol in symbols:
            if symbol in market_data_cache:
                current_prices[symbol] = market_data_cache[symbol]['price']
            else:
                # Fetch if not in cache
                data = market_streamer.fetch_real_time_data([symbol])
                if symbol in data:
                    current_prices[symbol] = data[symbol]['price']
                else:
                    current_prices[symbol] = 0
        
        # Analyze portfolio
        analyzer = PortfolioAnalyzer(holdings)
        
        # Calculate values
        portfolio_summary = analyzer.calculate_current_value(current_prices)
        
        # Calculate risk metrics
        risk_metrics = analyzer.calculate_risk_metrics()
        
        # Get allocation
        asset_allocation = analyzer.generate_asset_allocation(current_prices)
        
        # Get recommendations
        recommendations = analyzer.generate_recommendations(current_prices)
        
        # Generate comprehensive report
        report = {
            'timestamp': datetime.utcnow().isoformat(),
            'portfolio_summary': portfolio_summary,
            'risk_analysis': risk_metrics,
            'asset_allocation': asset_allocation,
            'recommendations': recommendations,
            'market_conditions': {
                'last_updated': datetime.utcnow().isoformat(),
                'stocks_tracked': len(current_prices)
            }
        }
        
        return jsonify({
            'success': True,
            'data': report
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/portfolio/nlp', methods=['POST'])
def process_nlp_query():
    """Process natural language queries"""
    try:
        data = request.get_json()
        query = data.get('query', '').strip()
        
        if not query:
            return jsonify({
                'success': False,
                'error': 'No query provided'
            }), 400
        
        # Get portfolio data for context
        symbols = [h['symbol'] for h in SAMPLE_PORTFOLIO]
        current_prices = {}
        for symbol in symbols:
            if symbol in market_data_cache:
                current_prices[symbol] = market_data_cache[symbol]['price']
        
        analyzer = PortfolioAnalyzer(SAMPLE_PORTFOLIO)
        portfolio_summary = analyzer.calculate_current_value(current_prices)
        risk_metrics = analyzer.calculate_risk_metrics()
        asset_allocation = analyzer.generate_asset_allocation(current_prices)
        recommendations = analyzer.generate_recommendations(current_prices)
        
        portfolio_data = {
            'portfolio_summary': portfolio_summary,
            'risk_metrics': risk_metrics,
            'asset_allocation': asset_allocation,
            'recommendations': recommendations
        }
        
        # Get market data for context
        market_data = {}
        if 'market' in query.lower() or any(symbol in query.upper() for symbol in symbols):
            market_data = market_data_cache
        
        # Process query
        response = nlp_processor.process_query(
            query, 
            portfolio_data, 
            market_data
        )
        
        return jsonify({
            'success': True,
            'data': response
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/market/data', methods=['GET'])
def get_market_data():
    """Get current market data"""
    try:
        symbols = request.args.get('symbols', '').split(',')
        symbols = [s.strip() for s in symbols if s.strip()]
        
        if not symbols:
            # Return all cached data
            data = market_data_cache
        else:
            # Return specific symbols
            data = {}
            for symbol in symbols:
                if symbol in market_data_cache:
                    data[symbol] = market_data_cache[symbol]
                else:
                    # Fetch if not in cache
                    fetched = market_streamer.fetch_real_time_data([symbol])
                    if symbol in fetched:
                        data[symbol] = fetched[symbol]
        
        return jsonify({
            'success': True,
            'data': data,
            'timestamp': datetime.utcnow().isoformat(),
            'count': len(data)
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/risk/metrics', methods=['GET'])
def get_risk_metrics():
    """Calculate portfolio risk metrics"""
    try:
        analyzer = PortfolioAnalyzer(SAMPLE_PORTFOLIO)
        
        # Get current prices
        symbols = [h['symbol'] for h in SAMPLE_PORTFOLIO]
        current_prices = {}
        for symbol in symbols:
            if symbol in market_data_cache:
                current_prices[symbol] = market_data_cache[symbol]['price']
        
        metrics = analyzer.calculate_risk_metrics()
        
        return jsonify({
            'success': True,
            'data': {
                'metrics': metrics,
                'interpretation': {
                    'sharpe_ratio': {
                        'range': '>1.0 is good, >2.0 is excellent',
                        'description': 'Measures risk-adjusted returns'
                    },
                    'sortino_ratio': {
                        'range': '>1.0 is good',
                        'description': 'Measures downside risk-adjusted returns'
                    },
                    'volatility': {
                        'range': '<20% is moderate, >30% is high',
                        'description': 'Annual standard deviation of returns'
                    },
                    'max_drawdown': {
                        'range': '>-20% is acceptable',
                        'description': 'Maximum loss from portfolio peak'
                    },
                    'beta': {
                        'range': '1 = market, >1 = more volatile, <1 = less volatile',
                        'description': 'Sensitivity to market movements'
                    }
                }
            }
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/reports/summary', methods=['GET'])
def generate_summary_report():
    """Generate summary portfolio report"""
    try:
        analyzer = PortfolioAnalyzer(SAMPLE_PORTFOLIO)
        
        # Get current prices
        symbols = [h['symbol'] for h in SAMPLE_PORTFOLIO]
        current_prices = {}
        for symbol in symbols:
            if symbol in market_data_cache:
                current_prices[symbol] = market_data_cache[symbol]['price']
        
        portfolio_summary = analyzer.calculate_current_value(current_prices)
        risk_metrics = analyzer.calculate_risk_metrics()
        asset_allocation = analyzer.generate_asset_allocation(current_prices)
        recommendations = analyzer.generate_recommendations(current_prices)
        
        report = {
            'generated_at': datetime.utcnow().isoformat(),
            'report_type': 'summary',
            'portfolio_overview': {
                'total_value': f"${portfolio_summary['total_value']:,.2f}",
                'total_invested': f"${portfolio_summary['total_cost']:,.2f}",
                'total_profit_loss': f"${portfolio_summary['total_profit_loss']:,.2f}",
                'total_return': f"{portfolio_summary['total_profit_loss_pct']:.2f}%"
            },
            'key_metrics': risk_metrics,
            'top_holdings': sorted(
                portfolio_summary['holdings'],
                key=lambda x: x['value'],
                reverse=True
            )[:5],
            'risk_assessment': self._assess_risk_level(risk_metrics),
            'recommendations': recommendations[:3],  # Top 3 recommendations
            'next_steps': [
                'Review asset allocation monthly',
                'Rebalance if any stock exceeds 20% of portfolio',
                'Monitor risk metrics quarterly'
            ]
        }
        
        return jsonify({
            'success': True,
            'data': report
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

def _assess_risk_level(metrics):
    """Assess portfolio risk level based on metrics"""
    sharpe = metrics.get('sharpe_ratio', 0)
    volatility = metrics.get('volatility', 0)
    max_dd = metrics.get('max_drawdown', 0)
    
    if sharpe > 1.5 and volatility < 0.15 and max_dd > -0.15:
        return {
            'level': 'Low',
            'description': 'Conservative portfolio with good risk-adjusted returns'
        }
    elif sharpe > 1.0 and volatility < 0.25 and max_dd > -0.20:
        return {
            'level': 'Moderate',
            'description': 'Balanced portfolio with moderate risk'
        }
    else:
        return {
            'level': 'High',
            'description': 'Aggressive portfolio with higher risk'
        }

@app.route('/api/holdings', methods=['GET'])
def get_sample_holdings():
    """Get sample holdings for demo"""
    return jsonify({
        'success': True,
        'data': {
            'holdings': SAMPLE_PORTFOLIO,
            'description': 'Sample portfolio for demonstration'
        }
    })

if __name__ == '__main__':
    print("Starting Portfolio Intelligence API...")
    print("API Documentation: http://localhost:5000")
    print("Sample endpoints:")
    print("  GET  /api/portfolio/analyze - Analyze sample portfolio")
    print("  POST /api/portfolio/nlp - Ask questions about portfolio")
    print("  GET  /api/market/data - Get market data")
    app.run(debug=True, port=5000, host='0.0.0.0')