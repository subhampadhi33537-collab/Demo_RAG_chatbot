import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    groq_api_key=os.getenv("GROQ_API_KEY")
    hf_api_key=os.getenv("HUGGINGFACEHUB_API_TOKEN")

setting =Settings()

