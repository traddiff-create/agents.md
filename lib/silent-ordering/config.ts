export function hasSupabaseConfig() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function isDemoOrderingEnabled() {
  if (process.env.SILENT_ORDERING_DEMO_MODE === "1") {
    return true;
  }

  return process.env.NODE_ENV !== "production" && !hasSupabaseConfig();
}
