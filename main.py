import re
import os
import asyncio
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

from agent import universal_chain
from tools import extract_video_id, fetch_transcript, search_youtube, get_full_metadata, get_thumbnails

app = FastAPI(title="YT AI Studio", description="Autonomous YouTube Intelligence Agent API")

# Serve static directory for CSS/JS
if os.path.exists("static"):
    app.mount("/static", StaticFiles(directory="static"), name="static")

class ChatRequest(BaseModel):
    query: str
    active_video_id: Optional[str] = None

@app.get("/")
async def read_root():
    """Serve the main frontend application dashboard."""
    if os.path.exists("index.html"):
        return FileResponse("index.html")
    return {"message": "YT AI Studio Backend Server Running"}

@app.post("/api/chat")
async def chat_endpoint(request: ChatRequest):
    """
    Process user query through universal agentic chain and return structured output
    including final response, executed tools, selective workspace data, and target focus tab.
    """
    query_text = request.query.strip()
    if not query_text:
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    # If an active video is loaded in the workspace, prepend context so agent knows what 'this video' refers to
    effective_query = query_text
    if request.active_video_id and request.active_video_id.strip():
        effective_query = f"[Active YouTube Video: https://www.youtube.com/watch?v={request.active_video_id.strip()}]\nUser Question: {query_text}"

    try:
        # Run agent invocation in threadpool to prevent blocking async loop
        loop = asyncio.get_event_loop()
        messages = await loop.run_in_executor(None, lambda: universal_chain.invoke({"query": effective_query}))

        final_response = messages[-1].content if messages else "No response generated."

        # Extract executed tools list from message history
        executed_tools = []
        for msg in messages:
            if hasattr(msg, 'tool_calls') and msg.tool_calls:
                for tc in msg.tool_calls:
                    if tc.get('name') and tc['name'] not in executed_tools:
                        executed_tools.append(tc['name'])

        # Determine target focus tab based on intent and executed tools
        focus_tab = "tabSummary"
        query_lower = query_text.lower()

        if "get_thumbnails" in executed_tools or "thumbnail" in query_lower:
            focus_tab = "tabThumbnails"
        elif "get_full_metadata" in executed_tools or any(w in query_lower for w in ["stat", "views", "likes", "duration", "metadata"]):
            focus_tab = "tabStats"
        elif "transcript" in query_lower:
            focus_tab = "tabTranscript"

        # Extract video ID/URL from query or tool outputs
        video_id = None
        extracted_id = extract_video_id.invoke({"url": query_text})
        if extracted_id and not extracted_id.startswith("Error"):
            video_id = extracted_id
        else:
            # Fallback regex search for YouTube URL pattern in query or message contents
            match = re.search(r'(?:v=|be/|embed/|shorts/|live/)([a-zA-Z0-9_-]{11})', str(messages))
            if match:
                video_id = match.group(1)
            elif request.active_video_id:
                video_id = request.active_video_id.strip()

        # Selectively enrich response with workspace data depending on tools executed & intent
        video_info = None
        transcript_data = None
        thumbnails_data = []

        if video_id:
            video_url = f"https://www.youtube.com/watch?v={video_id}"

            # Always update preview card basic metadata if a video is active
            raw_meta = await loop.run_in_executor(None, lambda: get_full_metadata.invoke({"url": video_url}))
            if isinstance(raw_meta, dict) and 'error' not in raw_meta:
                video_info = {
                    "video_id": video_id,
                    "embed_url": f"https://www.youtube.com/embed/{video_id}",
                    "title": raw_meta.get("title") or "YouTube Video",
                    "channel": raw_meta.get("channel") or "YouTube Channel",
                    "views": raw_meta.get("views") or 0,
                    "likes": raw_meta.get("likes") or 0,
                    "comments": raw_meta.get("comments") or 0,
                    "duration": f"{raw_meta.get('duration') // 60}m {raw_meta.get('duration') % 60}s" if raw_meta.get('duration') else "N/A"
                }

            # Selectively fetch transcript if transcript or summary tool was executed / requested
            if "fetch_transcript" in executed_tools or "transcript" in query_lower or "summar" in query_lower:
                raw_transcript = await loop.run_in_executor(None, lambda: fetch_transcript.invoke({"video_id": video_id}))
                if raw_transcript and not str(raw_transcript).startswith("Error"):
                    transcript_data = str(raw_transcript)

            # Selectively fetch thumbnails if thumbnail tool was executed / requested
            if "get_thumbnails" in executed_tools or "thumbnail" in query_lower:
                raw_thumbs = await loop.run_in_executor(None, lambda: get_thumbnails.invoke({"url": video_url}))
                if isinstance(raw_thumbs, list) and len(raw_thumbs) > 0 and 'error' not in raw_thumbs[0]:
                    thumbnails_data = raw_thumbs

        return {
            "response": final_response,
            "executed_tools": executed_tools,
            "focus_tab": focus_tab,
            "video_info": video_info,
            "transcript": transcript_data,
            "thumbnails": thumbnails_data
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error executing query: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
