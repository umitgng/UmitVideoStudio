/** True when a static file is served; lets templates skip assets that are not made yet. */
export const fileExists = async (url: string): Promise<boolean> => {
  try {
    const res = await fetch(url, { method: "HEAD" });
    return res.ok;
  } catch {
    return false;
  }
};
