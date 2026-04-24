from dotenv import load_dotenv
import os

load_dotenv()

WN_API_BASE_URL = os.getenv("WN_API_BASE_URL", "https://api.wstw.at/gateway/WN_SMART_METER_API/1.0")
WN_CLIENT_ID = os.getenv("WN_CLIENT_ID")
WN_CLIENT_SECRET = os.getenv("WN_CLIENT_SECRET")
WN_API_KEY = os.getenv("WN_API_KEY")
WN_REDIRECT_URI = os.getenv("WN_REDIRECT_URI")
WN_APP_ID = os.getenv("WN_APP_ID")
WN_JWT_URL = os.getenv("WN_JWT_URL")
WN_PORTAL_USERNAME = os.getenv("WN_PORTAL_USERNAME")
WN_PORTAL_PASS = os.getenv("WN_PORTAL_PASS")
USE_MOCK_DATA = os.getenv("USE_MOCK_DATA", "true").lower() == "true"

HOUSEHOLD_PERSONS = int(os.getenv("HOUSEHOLD_PERSONS", "2"))
HOUSEHOLD_M2 = int(os.getenv("HOUSEHOLD_M2", "60"))
TARIFF_CENT_PER_KWH = float(os.getenv("TARIFF_CENT_PER_KWH", "13.8991"))
GRUNDPREIS_EUR_PER_YEAR = float(os.getenv("GRUNDPREIS_EUR_PER_YEAR", "73.7523"))

# ENTSO-E Transparency Platform
ENTSOE_API_TOKEN = os.getenv("ENTSOE_API_TOKEN")
ENTSOE_ZONE = "10YAT-APG------L"  # Austria
USE_MOCK_GRID_DATA = os.getenv("USE_MOCK_GRID_DATA", "true").lower() == "true"
USE_MOCK_PRICE_DATA = os.getenv("USE_MOCK_PRICE_DATA", "true").lower() == "true"
