import { z } from "zod";

import { env } from "../env";
import { requestJson } from "../sources/http";

const difficultyValues: Record<string, number> = {
  Easy: 1,
  Normal: 3,
  Hard: 5,
  Expert: 7,
  ExpertPlus: 9,
};

const ssrPreviewScoreSchema = z.object({
  score: z.object({
    playerId: z.string().min(1),
    score: z.number(),
    accuracy: z.number(),
    pp: z.number(),
    rank: z.int(),
    missedNotes: z.int().nonnegative(),
    badCuts: z.int().nonnegative(),
    fullCombo: z.boolean(),
    playerInfo: z
      .object({
        id: z.string(),
        name: z.string().optional(),
        country: z.string().optional(),
        avatar: z.string().nullish(),
      })
      .optional(),
  }),
  leaderboard: z.object({
    songName: z.string(),
    songSubName: z.string(),
    songAuthorName: z.string(),
    levelAuthorName: z.string(),
    songArt: z.string(),
    difficulty: z.object({ stars: z.number(), difficulty: z.string() }),
  }),
});

export async function fetchSsrReplayPreviewData(scoreId: string) {
  const result = await requestJson(
    `${env.VITE_SSR_API_URL}/scores/${scoreId}`,
    ssrPreviewScoreSchema,
    {
      source: "ssr",
      label: `SSR score ${scoreId}`,
      operation: "load-score-preview",
      signal: AbortSignal.timeout(4_000),
    },
  );
  return result.map((raw) => {
    const info = raw.score.playerInfo;
    return {
      leaderboard: {
        difficulty: {
          difficulty: difficultyValues[raw.leaderboard.difficulty.difficulty] ?? 0,
        },
        map: {
          coverUrl: raw.leaderboard.songArt,
          levelAuthorName: raw.leaderboard.levelAuthorName,
          songAuthorName: raw.leaderboard.songAuthorName,
          songName: raw.leaderboard.songName,
          songSubName: raw.leaderboard.songSubName,
        },
        realm: { stars: raw.leaderboard.difficulty.stars },
      },
      score: {
        accuracy: raw.score.accuracy,
        badCuts: raw.score.badCuts,
        fullCombo: raw.score.fullCombo,
        missedNotes: raw.score.missedNotes,
        modifiedScore: raw.score.score,
        pp: raw.score.pp,
        rank: raw.score.rank,
        player: {
          id: raw.score.playerId,
          name: info?.name ?? "Player",
          avatar: info?.avatar ?? "",
          country: info?.country ?? "",
        },
      },
    };
  });
}
