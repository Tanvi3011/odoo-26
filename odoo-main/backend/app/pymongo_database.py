from pymongo import MongoClient
from dotenv import load_dotenv
import os
import ssl
import certifi
from pathlib import Path

# Load .env from the backend directory
env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

# Singleton client to avoid creating new connections on each request
_client = None
_db = None

def get_database():
    global _client, _db
    
    if _db is not None:
        return _db
    
    mongo_url = os.getenv("MONGO_DB_URL")
    db_name = os.getenv("DATABASE_NAME", "dayflow_hrms")
    
    if not mongo_url:
        raise ValueError("MONGO_DB_URL environment variable not set")
    
    # Create custom SSL context for Python 3.13 compatibility
    ctx = ssl.create_default_context(cafile=certifi.where())
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    
    _client = MongoClient(
        mongo_url,
        tls=True,
        tlsCAFile=certifi.where(),
        tlsAllowInvalidCertificates=True,
        serverSelectionTimeoutMS=10000,
        connectTimeoutMS=10000,
        socketTimeoutMS=10000,
    )
    
    _db = _client[db_name]
    
    # Test connection
    try:
        _client.admin.command('ping')
        print(f"Successfully connected to MongoDB database: {db_name}")
    except Exception as e:
        print(f"MongoDB connection error: {e}")
        # Don't raise - allow app to continue and retry later
    
    return _db

if __name__ == '__main__':
    dayflowhrms = get_database()