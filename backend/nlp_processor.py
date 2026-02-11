import re
import nltk
import json

# Download NLTK data on first run
try:
    nltk.data.find('tokenizers/punkt')
except:
    nltk.download('punkt')

class NLPQueryProcessor:
    def __init__(self):
        # Define query patterns
        self.patterns = {
            'risk': r'\b(risk|risky|volatile|volatility|danger|safe|safety|sharpe|beta)\b',
            'performance': r'\b(performance|return|profit|gain|loss|earning|performing|p&l|profit loss)\b',
            'allocation': r'\b(allocation|diversif|concentrat|distribut|split|ratio|percentage|sector)\b',
            'recommendation': r'\b(buy|sell|hold|recommend|suggestion|advice|should|best|worst|improve)\b',
            'summary': r'\b(summary|overview|status|update|current|now|today|value|worth)\b',
            'comparison': r'\b(compare|versus|vs|against|difference|better|worse|than)\b',
            'market': r'\b(market|price|stock|share|quote|trading)\b'
        }
        
    def process_query(self, query, portfolio_data=None, market_data=None):
        """Process natural language query and generate response"""
        query_lower = query.lower()
        
        # Detect query type
        query_type = self._detect_query_type(query_lower)
        
        # Extract entities
        entities = self._extract_entities(query_lower)
        
        # Generate response based on query type
        response = self._generate_response(
            query_type, 
            entities, 
            portfolio_data, 
            market_data
        )
        
        return {
            'query': query,
            'query_type': query_type,
            'entities': entities,
            'response': response['text'],
            'data': response.get('data', {}),
            'suggested_actions': response.get('suggested_actions', [])
        }
    
    def _detect_query_type(self, query):
        """Detect what type of query this is"""
        for qtype, pattern in self.patterns.items():
            if re.search(pattern, query):
                return qtype
        return 'general'
    
    def _extract_entities(self, query):
        """Extract important entities from query"""
        entities = {
            'stocks': [],
            'metrics': [],
            'timeframes': [],
            'actions': []
        }
        
        # Extract stock symbols (uppercase 1-5 letters)
        stock_pattern = r'\b([A-Z]{1,5})\b'
        entities['stocks'] = re.findall(stock_pattern, query.upper())
        
        # Extract metrics
        metric_keywords = ['sharpe', 'beta', 'volatility', 'return', 'drawdown', 'value', 'price']
        for metric in metric_keywords:
            if metric in query:
                entities['metrics'].append(metric)
                
        # Extract timeframes
        timeframe_keywords = ['today', 'yesterday', 'week', 'month', 'year', 'quarter', 'ytd']
        for tf in timeframe_keywords:
            if tf in query:
                entities['timeframes'].append(tf)
        
        # Extract actions
        action_keywords = ['buy', 'sell', 'hold', 'add', 'remove', 'increase', 'decrease']
        for action in action_keywords:
            if action in query:
                entities['actions'].append(action)
                
        return entities
    
    def _generate_response(self, query_type, entities, portfolio_data, market_data):
        """Generate response based on query type"""
        
        responses = {
            'risk': {
                'text': "I'll analyze your portfolio risk metrics including Sharpe ratio, volatility, and maximum drawdown.",
                'data': portfolio_data.get('risk_metrics', {}) if portfolio_data else {}
            },
            'performance': {
                'text': "Here's your portfolio performance analysis including returns, profit/loss, and YTD performance.",
                'data': portfolio_data.get('portfolio_summary', {}) if portfolio_data else {}
            },
            'allocation': {
                'text': "Let me show you your asset allocation by stock and sector for diversification analysis.",
                'data': portfolio_data.get('asset_allocation', {}) if portfolio_data else {}
            },
            'recommendation': {
                'text': "Based on your portfolio analysis, I'll provide personalized investment recommendations.",
                'suggested_actions': portfolio_data.get('recommendations', []) if portfolio_data else []
            },
            'summary': {
                'text': "Here's a summary of your portfolio including total value, holdings, and recent performance.",
                'data': portfolio_data.get('portfolio_summary', {}) if portfolio_data else {}
            },
            'market': {
                'text': "Let me fetch the latest market data for your requested stocks.",
                'data': market_data if market_data else {}
            },
            'general': {
                'text': "I can help you analyze your portfolio. You can ask me about:\n"
                       "• Portfolio risk and performance\n"
                       "• Asset allocation and diversification\n"
                       "• Investment recommendations\n"
                       "• Current market data\n"
                       "• Specific stock analysis"
            }
        }
        
        base_response = responses.get(query_type, responses['general'])
        
        # Customize with entities
        if entities['stocks']:
            stocks = ', '.join(entities['stocks'])
            base_response['text'] += f" Specifically for {stocks}."
            
        if entities['timeframes']:
            timeframe = entities['timeframes'][0]
            base_response['text'] += f" Looking at {timeframe} performance."
            
        return base_response