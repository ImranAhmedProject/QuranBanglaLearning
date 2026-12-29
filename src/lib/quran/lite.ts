import { getSurahs } from "./server";

/** The few surah fields client lists need. */
export const liteSurahs = () => getSurahs().map(({ n, slug, bn, name, count }) => ({ n, slug, bn, name, count }));
