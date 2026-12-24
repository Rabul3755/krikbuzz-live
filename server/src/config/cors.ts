export const getAllowedOrigins = (): string[] => {
  const origins = process.env.CLIENT_URL?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (!origins?.length) {
    throw new Error("CLIENT_URL is missing from environment variables");
  }

  return origins;
};

export const isOriginAllowed = (origin: string | undefined): boolean =>
  origin === undefined || getAllowedOrigins().includes(origin);
