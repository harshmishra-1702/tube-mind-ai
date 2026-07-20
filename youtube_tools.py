import sys
import io
import json

# Ensure UTF-8 stdout encoding for Windows CLI / Unicode output
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

from tools import tools
from agent import universal_chain

if __name__ == "__main__":
    # Print schemas on startup
    for t in tools:
        schema = {
            "name": t.name,
            "description": t.description,
            "parameters": t.args_schema.schema() if t.args_schema else {},
            "return": t.return_type if hasattr(t, "return_type") else None
        }
        print(json.dumps(schema, indent=2))

    message = input("Enter your query (e.g., 'Summarize this video...' or 'What are trending US videos?'): ")
    query = {"query": message}
    
    print("Running the universal agentic chain...")
    
    try:
        # Invoke the recursive chain
        result = universal_chain.invoke(query)
        
        # The result is a list of messages. We want the content of the final AI response.
        print("\nFinal Output:\n", result[-1].content)
        
    except Exception as e:
        print(f"\nAn error occurred during execution: {e}")