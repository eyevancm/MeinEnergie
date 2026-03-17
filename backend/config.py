from dotenv import load_dotenv
import os

load_dotenv()

WN_API_BASE_URL = os.getenv("WN_API_BASE_URL", "https://api.wstw.at/gateway/WN_SMART_METER_API/1.0")
WN_CLIENT_ID = os.getenv("WN_CLIENT_ID")
WN_CLIENT_SECRET = os.getenv("WN_CLIENT_SECRET")
WN_API_KEY = os.getenv("WN_API_KEY")
USE_MOCK_DATA = os.getenv("USE_MOCK_DATA", "true").lower() == "true"
