import { initBotId } from "botid/client/core"

// Painting costs money; BotID turns away scripted callers before the pipeline runs.
initBotId({
  protect: [
    { path: "/api/paint", method: "POST" },
    { path: "/api/report", method: "POST" },
  ],
})
