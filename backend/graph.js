import { MessagesAnnotation, StateGraph } from "@langchain/langgraph";
import { SystemMessage } from "@langchain/core/messages";
import llm from "./config/llm.js";

import {ToolNode} from "@langchain/langgraph/prebuilt"
import webSearchTool from "./tools/webSearchTool.js";
import fetchTool from "./tools/fetchTool.js";


const tools=[webSearchTool,fetchTool]

const llmWithTools= llm.bindTools(tools)
const llmRes = async (state) => {
    const response = await llmWithTools.invoke([
        new SystemMessage(
            "When the user asks you to fetch, open, read, summarize, or analyze a URL, call the fetch_url tool before answering. Do not claim you cannot browse. If fetching fails, explain that clearly."
        ),
        ...state.messages,
    ])
    return { messages: [response] }
}


const toolNode = new ToolNode(tools)

const shouldContinue= async(state)=>{
    const lastMessage = state.messages.at(-1)
    return lastMessage?.tool_calls?.length ? "toolNode" : "__end__"
}
const graph = new StateGraph(MessagesAnnotation)
.addNode("llm",llmRes)
.addNode("toolNode",toolNode)
.addEdge("__start__","llm")
.addConditionalEdges("llm",shouldContinue)
.addEdge("toolNode","llm")
.compile()

export default graph