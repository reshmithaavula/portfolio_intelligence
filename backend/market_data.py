import yfinance as yf
import pandas as pd
from datetime import datetime, timedelta
import threading
import time
import redis
import json

class MarketDataStreamer:
    def __init__(self, redis_client=None):
        self.redis_client = redis_client
        self.watchlist = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA', 'NFLX', 'NVDA', '^GSPC']
        
    def fetch_real_time_data(self, symbols=None):
        """Fetch real-time market data for given symbols"""
        if symbols is None:
            symbols = self.watchlist
            
        data = {}
        for symbol in symbols:
            try:
                ticker = yf.Ticker(symbol)
                hist = ticker.history(period='1d', interval='1m')
                
                if not hist.empty:
                    latest = hist.iloc[-1]
                    market_data = {
                        'symbol': symbol,
                        'price': round(float(latest['Close']), 2),
                        'open': round(float(latest['Open']), 2),
                        'high': round(float(latest['High']), 2),
                        'low': round(float(latest['Low']), 2),
                        'volume': int(latest['Volume']),
                        'timestamp': datetime.utcnow().isoformat(),
                        'change': round(float(latest['Close'] - latest['Open']), 2),
                        'change_percent': round(((latest['Close'] / latest['Open']) - 1) * 100, 2)
                    }
                    
                    # Publish to Redis if available
                    if self.redis_client:
                        self.redis_client.publish('market_updates', json.dumps(market_data))
                        self.redis_client.set(f'market:{symbol}', json.dumps(market_data))
                    
                    data[symbol] = market_data
            except Exception as e:
                print(f"Error fetching {symbol}: {e}")
                data[symbol] = {
                    'symbol': symbol,
                    'price': 0,
                    'error': str(e)
                }
                
        return data
    
    def get_historical_data(self, symbol, period='1mo'):
        """Get historical data for analysis"""
        try:
            ticker = yf.Ticker(symbol)
            hist = ticker.history(period=period)
            return hist
        except Exception as e:
            print(f"Error fetching historical data for {symbol}: {e}")
            return pd.DataFrame()
    
    def get_multiple_historical_data(self, symbols, period='1mo'):
        """Get historical data for multiple symbols"""
        data = {}
        for symbol in symbols:
            data[symbol] = self.get_historical_data(symbol, period)
        return data