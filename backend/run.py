from app import app

if __name__ == '__main__':
    print("=" * 60)
    print("PORTFOLIO INTELLIGENCE SYSTEM")
    print("=" * 60)
    print("\nStarting backend server...")
    print("Server will be available at: http://localhost:5000")
    print("\nPress Ctrl+C to stop the server")
    print("\n" + "=" * 60)
    
    app.run(debug=True, port=5000, host='0.0.0.0')