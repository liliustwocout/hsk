// Đọc biến môi trường một chỗ duy nhất. Gọi lười (lazy) để test có thể đổi env giữa các lần chạy.

export function config() {
  const e = process.env;
  const backend = e.DATA_BACKEND || (e.SUPABASE_URL ? "supabase" : "memory");
  return {
    backend,
    supabaseUrl: e.SUPABASE_URL || "",
    supabaseKey: e.SUPABASE_SERVICE_ROLE_KEY || "",
    jwtSecret: e.JWT_SECRET || "",
    teacherRegCode: (e.TEACHER_REG_CODE || "").trim(),
    adminRegCode: (e.ADMIN_REG_CODE || "").trim(),
    seedDemo: e.SEED_DEMO === "1",
    seedDemoPassword: e.SEED_DEMO_PASSWORD || "",
    geminiKey: e.GEMINI_API_KEY || "",
    isProd: e.NODE_ENV === "production" || e.VERCEL_ENV === "production",
    sessionDays: 7,
  };
}

export function assertConfig() {
  const c = config();
  const missing = [];
  if (!c.jwtSecret || c.jwtSecret.length < 32) missing.push("JWT_SECRET (>= 32 ký tự)");
  if (c.backend === "supabase") {
    if (!c.supabaseUrl) missing.push("SUPABASE_URL");
    if (!c.supabaseKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  }
  if (missing.length) {
    const err = new Error("Thiếu cấu hình máy chủ: " + missing.join(", "));
    err.status = 500;
    throw err;
  }
  return c;
}
