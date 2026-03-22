import { generateText, Output } from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";

const PlayAnalysisSchema = z.object({
  summary: z
    .string()
    .describe("A 2-3 sentence summary of what happens on this play"),
  formation: z.object({
    offense: z.string().describe("Offensive formation name, e.g. Shotgun Spread, I-Formation, Pistol Trips"),
    defense: z.string().describe("Defensive formation name, e.g. Cover 3, Nickel, 4-3 Under"),
  }),
  playType: z
    .string()
    .describe("Type of play: Run, Pass, Screen, Play Action, RPO, etc."),
  keyPlayers: z
    .array(
      z.object({
        position: z.string().describe("Position abbreviation: QB, RB, WR, TE, OL, DL, LB, CB, S"),
        role: z.string().describe("What this player does on the play"),
        description: z.string().describe("Detailed description of the player's action"),
      })
    )
    .describe("Key players involved in the play (3-6 players)"),
  result: z
    .string()
    .describe("Outcome: Completion, Incompletion, Rush, Sack, Touchdown, Interception, etc."),
  yardage: z.number().nullable().describe("Estimated yards gained or lost, null if unclear"),
  diagram: z.object({
    offensePlayers: z.array(
      z.object({
        id: z.string(),
        x: z.number().min(0).max(100).describe("X position as percentage of field width (0=left sideline, 100=right sideline)"),
        y: z.number().min(0).max(100).describe("Y position as percentage of field segment (0=line of scrimmage at bottom, 100=deep downfield)"),
        label: z.string().describe("Short label like QB, RB, WR1, WR2, TE, LT, LG, C, RG, RT"),
        position: z.string(),
      })
    ).describe("11 offensive players positioned pre-snap"),
    defensePlayers: z.array(
      z.object({
        id: z.string(),
        x: z.number().min(0).max(100),
        y: z.number().min(0).max(100),
        label: z.string().describe("Short label like DE, DT, MLB, OLB, CB1, CB2, FS, SS"),
        position: z.string(),
      })
    ).describe("11 defensive players positioned pre-snap"),
    ballCarrierPath: z.array(
      z.object({
        x: z.number().min(0).max(100),
        y: z.number().min(0).max(100),
      })
    ).nullable().describe("Path the ball carrier takes after the snap, as waypoints"),
    routes: z.array(
      z.object({
        playerId: z.string().describe("ID of the player running this route"),
        path: z.array(z.object({ x: z.number(), y: z.number() })),
        type: z.enum(["run", "pass", "block"]),
      })
    ).describe("Routes, run paths, and blocking assignments for key players"),
  }),
});

export async function POST(req: Request) {
  const { videoUrl } = await req.json();

  if (!videoUrl) {
    return Response.json({ error: "videoUrl is required" }, { status: 400 });
  }

  const { output } = await generateText({
    model: google("gemini-2.5-flash"),
    output: Output.object({ schema: PlayAnalysisSchema }),
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `You are an expert football analyst. Analyze this football game film clip and provide a detailed breakdown.

For the diagram:
- Position all 22 players in their pre-snap alignment
- X coordinates: 0 = left sideline, 50 = center of field, 100 = right sideline
- Y coordinates: 0 = line of scrimmage (bottom), higher values = further downfield
- Offensive line should be near y=10-15, skill positions spread out
- Defense should be at y=20-40 depending on depth
- Include routes for receivers and the ball carrier path after the snap
- Mark blocking assignments as "block" type routes

Provide accurate formation names, play type, and player roles. Be specific about what you see in the film.`,
          },
          {
            type: "file",
            data: new URL(videoUrl),
            mediaType: "video/mp4",
          },
        ],
      },
    ],
  });

  return Response.json({ analysis: output });
}
