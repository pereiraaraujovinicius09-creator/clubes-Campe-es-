/** Presentation tiers; player ratings and career records remain unchanged. */
export type OvrTier = "bronze" | "prata" | "ouro" | "elite";
export const ovrTier = (rating: number): OvrTier => rating >= 85 ? "elite" : rating >= 75 ? "ouro" : rating >= 65 ? "prata" : "bronze";