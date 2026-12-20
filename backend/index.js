import express from "express"
import dotenv from "dotenv"
dotenv.config()
import graph from "./graph.js";

const app = express()

const PORT = process.env.PORT || 5000
const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || "*"

app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", ALLOWED_ORIGIN)
    res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
    res.header("Access-Control-Allow-Headers", "Content-Type,Authorization")
    if (req.method === "OPTIONS") {
        return res.sendStatus(204)
    }
    next()
})

app.use(express.json())
app.get("/health",(req,res)=>{
    return res.json({"message":"healthy"})
})



app.post("/chat",async(req,res)=>{

    const { query } = req.body ?? {}

    if (typeof query !== "string" || !query.trim()) {
        return res.status(400).json({ error: "A non-empty query is required." })
    }

    try {
        const result = await graph.invoke({ messages: [{ role: "user", content: query }] })
        const aiMessage = result.messages.at(-1)

        if (!aiMessage) {
            throw new Error("The chat graph returned no messages.")
        }

        return res.json(aiMessage.content)
    } catch (error) {
        console.error("Chat request failed:", error)
        return res.status(502).json({ error: "The AI service could not complete the request." })
    }

})



app.listen(PORT,()=>{
    console.log(`Server started on PORT ${PORT}`)
})