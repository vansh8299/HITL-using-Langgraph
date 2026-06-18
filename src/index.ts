import express from "express";
import cors from "cors";
import AgentRouter from "./routes/graph";
import { env } from "./utils/env";

const app = express();

console.log("[SERVER] Initializing middleware...");

// Fix: Call express.json() as a function
app.use(express.json());

app.use(
  cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
    credentials: false,
  }),
);

console.log("[SERVER] CORS enabled for http://localhost:3000");

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[REQUEST] ${req.method} ${req.path} - Body: ${JSON.stringify(req.body)}`);
  next();
});

app.use("/agent", AgentRouter);

console.log("[SERVER] Routes registered");

app.listen(env.PORT, () => {
  console.log(`[SERVER] Server is now running on port: ${env.PORT}`);
});
