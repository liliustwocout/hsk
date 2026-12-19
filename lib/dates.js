/** Ngày theo giờ Việt Nam, dạng YYYY-MM-DD (máy chủ có thể chạy giờ UTC). */
export const dayVN = ts => new Date(ts).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
