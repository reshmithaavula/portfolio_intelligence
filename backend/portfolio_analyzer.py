import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import yfinance as yf
import json

class PortfolioAnalyzer:
    def __init__(self, holdings_data):
        """
        holdings_data: List of dicts with {symbol, quantity, purchase_price, purchase_date}
        """
        self.holdings = holdings_data
        
    def calculate_current_value(self, current_prices):
        """Calculate current portfolio value"""
        total_value = 0
        total_cost = 0
        holdings_value = []
        
        for holding in self.holdings:
            symbol = holding['symbol']
            quantity = holding['quantity']
            purchase_price = holding['purchase_price']
            current_price = current_prices.get(symbol, 0)
            
            value = quantity * current_price
            cost = quantity * purchase_price
            profit_loss = value - cost
            profit_loss_pct = ((current_price / purchase_price) - 1) * 100 if purchase_price > 0 else 0
            
            total_value += value
            total_cost += cost
            
            holdings_value.append({
                'symbol': symbol,
                'quantity': quantity,
                'current_price': round(current_price, 2),
                'purchase_price': round(purchase_price, 2),
                'value': round(value, 2),
                'cost': round(cost, 2),
                'profit_loss': round(profit_loss, 2),
                'profit_loss_pct': round(profit_loss_pct, 2)
            })
            
        total_pl = total_value - total_cost
        total_pl_pct = ((total_value / total_cost) - 1) * 100 if total_cost > 0 else 0
        
        return {
            'total_value': round(total_value, 2),
            'total_cost': round(total_cost, 2),
            'total_profit_loss': round(total_pl, 2),
            'total_profit_loss_pct': round(total_pl_pct, 2),
            'holdings': holdings_value,
            'as_of': datetime.utcnow().isoformat()
        }
    
    def calculate_risk_metrics(self, risk_free_rate=0.02):
        """Calculate portfolio risk metrics"""
        # Get historical returns for each holding
        returns_data = {}
        
        for holding in self.holdings:
            symbol = holding['symbol']
            try:
                ticker = yf.Ticker(symbol)
                hist = ticker.history(period='1y')
                
                if len(hist) > 30:  # Ensure enough data
                    returns = hist['Close'].pct_change().dropna()
                    returns_data[symbol] = returns
            except Exception as e:
                print(f"Error fetching data for {symbol}: {e}")
                continue
        
        if not returns_data:
            return {}
        
        # Create portfolio returns (equally weighted for simplicity)
        portfolio_returns = pd.DataFrame(returns_data).mean(axis=1)
        
        # Calculate metrics
        annual_return = portfolio_returns.mean() * 252
        annual_volatility = portfolio_returns.std() * np.sqrt(252)
        
        if annual_volatility > 0:
            sharpe_ratio = (annual_return - risk_free_rate) / annual_volatility
        else:
            sharpe_ratio = 0
        
        # Calculate maximum drawdown
        cumulative = (1 + portfolio_returns).cumprod()
        running_max = cumulative.expanding().max()
        drawdown = (cumulative - running_max) / running_max
        max_drawdown = drawdown.min()
        
        # Calculate Beta (against S&P 500)
        try:
            spy = yf.Ticker('^GSPC')
            spy_hist = spy.history(period='1y')
            spy_returns = spy_hist['Close'].pct_change().dropna()
            
            # Align dates
            aligned_returns = pd.concat([portfolio_returns, spy_returns], axis=1, join='inner')
            aligned_returns.columns = ['portfolio', 'market']
            
            if len(aligned_returns) > 10:
                covariance = aligned_returns.cov().iloc[0, 1]
                market_variance = aligned_returns['market'].var()
                beta = covariance / market_variance if market_variance != 0 else 1
            else:
                beta = 1
        except Exception as e:
            print(f"Error calculating beta: {e}")
            beta = 1
        
        # Calculate Sortino ratio (downside risk only)
        downside_returns = portfolio_returns[portfolio_returns < 0]
        downside_deviation = downside_returns.std() * np.sqrt(252) if len(downside_returns) > 0 else 0
        sortino_ratio = (annual_return - risk_free_rate) / downside_deviation if downside_deviation > 0 else 0
        
        return {
            'sharpe_ratio': round(sharpe_ratio, 3),
            'sortino_ratio': round(sortino_ratio, 3),
            'volatility': round(annual_volatility, 3),
            'annual_return': round(annual_return, 3),
            'max_drawdown': round(max_drawdown, 3),
            'beta': round(beta, 3),
            'risk_free_rate': risk_free_rate
        }
    
    def generate_asset_allocation(self, current_prices):
        """Generate asset allocation breakdown"""
        current_value = self.calculate_current_value(current_prices)
        holdings_value = current_value['holdings']
        total_value = current_value['total_value']
        
        if total_value == 0:
            return {
                'by_stock': {},
                'by_sector': {},
                'total_value': 0
            }
        
        # Define sectors (simplified)
        sectors = {
            'Technology': ['AAPL', 'MSFT', 'GOOGL', 'NVDA', 'AMD', 'INTC', 'CSCO'],
            'Consumer': ['AMZN', 'TSLA', 'NFLX', 'WMT', 'TGT', 'COST'],
            'Finance': ['JPM', 'BAC', 'GS', 'MS', 'V', 'MA'],
            'Healthcare': ['JNJ', 'PFE', 'UNH', 'MRK', 'ABT'],
            'Industrial': ['CAT', 'BA', 'HON', 'GE', 'MMM']
        }
        
        allocation = {
            'by_stock': {},
            'by_sector': {},
            'total_value': total_value
        }
        
        for holding in holdings_value:
            symbol = holding['symbol']
            value = holding['value']
            
            # By stock
            allocation['by_stock'][symbol] = {
                'value': value,
                'percentage': (value / total_value) * 100
            }
            
            # Categorize by sector
            sector_found = False
            for sector, stocks in sectors.items():
                if symbol in stocks:
                    if sector not in allocation['by_sector']:
                        allocation['by_sector'][sector] = {
                            'value': 0,
                            'percentage': 0,
                            'stocks': []
                        }
                    allocation['by_sector'][sector]['value'] += value
                    allocation['by_sector'][sector]['stocks'].append(symbol)
                    sector_found = True
                    break
            
            if not sector_found:
                if 'Other' not in allocation['by_sector']:
                    allocation['by_sector']['Other'] = {
                        'value': 0,
                        'percentage': 0,
                        'stocks': []
                    }
                allocation['by_sector']['Other']['value'] += value
                allocation['by_sector']['Other']['stocks'].append(symbol)
        
        # Calculate sector percentages
        for sector in allocation['by_sector']:
            allocation['by_sector'][sector]['percentage'] = (
                allocation['by_sector'][sector]['value'] / total_value
            ) * 100
        
        return allocation
    
    def generate_recommendations(self, current_prices):
        """Generate investment recommendations"""
        current_value = self.calculate_current_value(current_prices)
        risk_metrics = self.calculate_risk_metrics()
        allocation = self.generate_asset_allocation(current_prices)
        
        recommendations = []
        
        # Check concentration risk
        if allocation['by_stock']:
            max_concentration = max(
                stock['percentage'] for stock in allocation['by_stock'].values()
            )
            if max_concentration > 20:
                recommendations.append({
                    'type': 'warning',
                    'title': 'High Concentration Risk',
                    'message': f'One stock represents {max_concentration:.1f}% of your portfolio. Consider diversifying.',
                    'action': 'Rebalance to reduce single-stock exposure'
                })
        
        # Check sector concentration
        if allocation['by_sector']:
            tech_allocation = allocation['by_sector'].get('Technology', {'percentage': 0})['percentage']
            if tech_allocation > 40:
                recommendations.append({
                    'type': 'warning',
                    'title': 'Technology Sector Overweight',
                    'message': f'Technology sector represents {tech_allocation:.1f}% of your portfolio.',
                    'action': 'Consider adding exposure to other sectors'
                })
        
        # Check Sharpe ratio
        sharpe = risk_metrics.get('sharpe_ratio', 0)
        if sharpe < 0.5:
            recommendations.append({
                'type': 'info',
                'title': 'Low Risk-Adjusted Returns',
                'message': f'Sharpe ratio is {sharpe:.2f} (below 0.5).',
                'action': 'Consider rebalancing for better risk-adjusted returns'
            })
        
        # Add positive recommendations
        if sharpe > 1.5:
            recommendations.append({
                'type': 'success',
                'title': 'Excellent Risk-Adjusted Returns',
                'message': f'Sharpe ratio is {sharpe:.2f} (above 1.5).',
                'action': 'Continue with current strategy'
            })
        
        # Check for stocks with large losses
        for holding in current_value['holdings']:
            if holding['profit_loss_pct'] < -20:
                recommendations.append({
                    'type': 'warning',
                    'title': f'Large Loss in {holding["symbol"]}',
                    'message': f'{holding["symbol"]} is down {abs(holding["profit_loss_pct"]):.1f}%.',
                    'action': f'Review {holding["symbol"]} fundamentals'
                })
        
        # General recommendation if no specific issues
        if not recommendations:
            recommendations.append({
                'type': 'success',
                'title': 'Portfolio Looks Good',
                'message': 'Your portfolio is well-diversified with good risk metrics.',
                'action': 'Continue monitoring and periodic rebalancing'
            })
        
        return recommendations