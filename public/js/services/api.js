/* Client gọi BE. Mọi truy cập mạng của app đi qua đây (trừ video/YouTube/CDN). */
class ApiError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code || null;
  }
}

const Api = {
  async request(method, path, body) {
    let res;
    try {
      res = await fetch(API_BASE + path, {
        method,
        credentials: "same-origin",
        headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (_) {
      throw new ApiError(0, "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.", "network");
    }
    let data = null;
    try { data = await res.json(); } catch (_) {}
    if (!res.ok) throw new ApiError(res.status, (data && data.error) || `Lỗi máy chủ (${res.status}).`, data && data.code);
    return data;
  },

  // phiên đăng nhập
  me: () => Api.request("GET", "/auth/me"),
  login: (email, password) => Api.request("POST", "/auth/login", { email, password }),
  register: payload => Api.request("POST", "/auth/register", payload),
  logout: () => Api.request("POST", "/auth/logout", {}),
  changePassword: (currentPassword, newPassword) => Api.request("POST", "/auth/password", { currentPassword, newPassword }),

  // dữ liệu
  loadStore: () => Api.request("GET", "/store"),
  sync: changes => Api.request("POST", "/store", changes),

  // nghiệp vụ riêng
  createStudent: payload => Api.request("POST", "/students", payload),
  resetPassword: (studentId, password) => Api.request("POST", "/students/password", { studentId, password }),
  admin: payload => Api.request("POST", "/admin", payload),
  adminAudit: () => Api.request("GET", "/admin?limit=400"),
  consult: (name, phone) => Api.request("POST", "/consult", { name, phone }),
  ai: (systemPrompt, userPrompt) => Api.request("POST", "/ai", { systemPrompt, userPrompt }),
};
