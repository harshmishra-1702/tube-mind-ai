import os
import logging
import warnings
from dotenv import load_dotenv
from langchain.chat_models import init_chat_model

# Load environment variables from .env file
load_dotenv()

# Suppress Python warnings
warnings.filterwarnings("ignore")

# Suppress external loggers to clean up CLI output
pytube_logger = logging.getLogger('pytube')
pytube_logger.setLevel(logging.ERROR)

yt_dpl_logger = logging.getLogger('yt_dlp')
yt_dpl_logger.setLevel(logging.ERROR)

# Initialize the language model
llm = init_chat_model(
    "openai/gpt-4o-mini",
    model_provider="openai",
    openai_api_base="https://openrouter.ai/api/v1",
    openai_api_key=os.getenv("OPENAI_API_KEY")
)