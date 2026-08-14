"""
config.py
---------
Loads environment variables ONCE, in one place, using python-dotenv.

Every other file that needs a config value (API keys, app name, etc.)
should import the `settings` object from this file instead of calling
os.getenv() directly. This avoids scattering environment-variable
logic across the codebase and makes it obvious where all config
comes from.
"""

import os
from dotenv import load_dotenv

# Load variables from a local .env file (if present) into the process
# environment. In production (e.g. AWS App Runner), env vars are
# usually injected directly by the platform, so this line simply
# does nothing there — safe either way.
load_dotenv()


class Settings:
    """
    Simple settings container.

    We use a plain class (not a framework) so the config stays
    beginner-friendly and easy to trace: every value below maps
    directly to one line in .env.example.
    """

    APP_NAME: str = os.getenv("APP_NAME", "StudyGen AI Backend")
    APP_ENV: str = os.getenv("APP_ENV", "development")

    # AI provider key — Google Gemini (migrated from Anthropic Claude in Step 5).
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")

    # Used later to configure CORS so the React frontend can call this API.
    FRONTEND_ORIGIN: str = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")


# A single shared instance, imported everywhere else in the app.
settings = Settings()