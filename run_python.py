#!/usr/bin/env python3
"""
Python Backend Runner for Song Splitter App
Starts the FastAPI server with Socket.IO support
"""

import os
import sys
import subprocess
import platform

def check_python_version():
    """Check if Python version is compatible"""
    if sys.version_info < (3, 8):
        print("ERROR: Python 3.8+ is required")
        sys.exit(1)
    print(f"SUCCESS: Python {sys.version.split()[0]} detected")

def install_dependencies():
    """Install Python dependencies"""
    print("Installing Python dependencies...")
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"])
        print("SUCCESS: Dependencies installed successfully")
    except subprocess.CalledProcessError as e:
        print(f"ERROR: Failed to install dependencies: {e}")
        sys.exit(1)

def run_server():
    """Run the FastAPI server"""
    print("Starting Python backend server...")
    
    # Set environment variables
    os.environ.setdefault('PYTHONPATH', os.getcwd())
    
    try:
        # Run the FastAPI app with uvicorn
        subprocess.run([
            sys.executable, "-m", "uvicorn", 
            "src.app:socket_app", 
            "--reload", 
            "--host", "0.0.0.0", 
            "--port", "3000"
        ])
    except KeyboardInterrupt:
        print("\nServer stopped by user")
    except Exception as e:
        print(f"ERROR: Failed to start server: {e}")
        sys.exit(1)

def main():
    """Main function"""
    print("Song Splitter - Python Backend")
    print("=" * 40)
    
    check_python_version()
    
    # Ask user if they want to install dependencies
    install_deps = input("Install/update dependencies? (y/N): ").lower().strip()
    if install_deps in ['y', 'yes']:
        install_dependencies()
    
    print("\nStarting the backend server...")
    print("Health check will be available at: http://localhost:3000/health")
    print("API documentation will be available at: http://localhost:3000/docs")
    print("WebSocket endpoint: ws://localhost:3000/socket.io/")
    print("\nPress Ctrl+C to stop the server\n")
    
    run_server()

if __name__ == "__main__":
    main()
