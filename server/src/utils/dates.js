const iso = /^(20\d{2}-\d{2}-\d{2})(?:T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d))?$/;

export const parseDate = (value) => {
  const match = typeof value === "string" && iso.exec(value);
  if (!match) return null;

  // Check the local calendar date before applying any offset.
  const day = new Date(match[1]);
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== match[1]) {
    return null;
  }
  return new Date(value);
};
