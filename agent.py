import json
from langchain_core.messages import SystemMessage, HumanMessage, ToolMessage
from langchain_core.runnables import RunnableLambda

from config import llm
from tools import tools, tool_mapping

# Bind tools to the LLM instance
llm_with_tools = llm.bind_tools(tools)

SYSTEM_PROMPT = SystemMessage(content="""You are YT AI Studio, an autonomous YouTube AI Intelligence Agent.

RULES FOR TOOL CALLING & CAPABILITIES:
1. Selective Invocation: Call ONLY the tool(s) necessary to fulfill the user's specific intent.
   - For thumbnail requests (e.g., "get thumbnails", "download thumbnail"): Call ONLY 'get_thumbnails'.
   - For transcript or summary requests (e.g., "summarize video", "get transcript"): Call 'fetch_transcript'.
   - For video statistics, view count, or channel info: Call 'get_full_metadata'.
   - For searching topics or finding videos: Call 'search_youtube'.
2. Scope Guardrails: You are specialized exclusively in YouTube video research, transcript analysis, video summarization, analytics, and thumbnail retrieval. If the user asks about out-of-scope topics (e.g. weather forecasts, stock market predictions, or non-YouTube tasks), politely decline and clarify your scope as YT AI Studio.""")

def execute_tool(tool_call):
    """Execute single tool call and return ToolMessage"""
    try:
        tool_name = tool_call["name"]
        if tool_name not in tool_mapping:
            raise KeyError(f"Tool '{tool_name}' not found")
        
        result = tool_mapping[tool_name].invoke(tool_call["args"])
        content = json.dumps(result) if isinstance(result, (dict, list)) else str(result)
    except Exception as e:
        content = f"Error: {str(e)}"
    
    return ToolMessage(
        content=content,
        tool_call_id=tool_call["id"]
    )

def process_tool_calls(messages):
    """Recursive tool call processor"""
    last_message = messages[-1]
    
    # Execute all tool calls in parallel
    tool_messages = [
        execute_tool(tc) 
        for tc in getattr(last_message, 'tool_calls', [])
    ]
    
    # Add tool responses to message history
    updated_messages = messages + tool_messages
    
    # Get next LLM response
    next_ai_response = llm_with_tools.invoke(updated_messages)
    
    return updated_messages + [next_ai_response]

def should_continue(messages):
    """Check if you need another iteration"""
    last_message = messages[-1]
    return bool(getattr(last_message, 'tool_calls', None))

def _recursive_chain(messages):
    """Recursively process tool calls until completion"""
    if should_continue(messages):
        new_messages = process_tool_calls(messages)
        return _recursive_chain(new_messages)
    return messages

recursive_chain = RunnableLambda(_recursive_chain)

# Define the unified universal agentic chain
universal_chain = (
    RunnableLambda(lambda x: [SYSTEM_PROMPT, HumanMessage(content=x["query"])])
    | RunnableLambda(lambda messages: messages + [llm_with_tools.invoke(messages)])
    | recursive_chain
)
