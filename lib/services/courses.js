// Khóa học HSK: giá, mô tả và lộ trình. Admin sửa được; mọi người (kể cả khách) đọc được.
import { repo } from "../repo/index.js";

const road = (...items) => items.map(([title, detail]) => ({ title, detail }));

export const DEFAULT_COURSES = [
  { hsk: 1, title: "HSK 1 – Sơ cấp 1", desc: "Bắt đầu từ con số 0, phát âm Pinyin và 300 từ vựng chuẩn 3.0.", fee: "5.000.000đ",
    roadmap: road(["Phát âm và thanh điệu", "4 thanh điệu, bảng Pinyin, luyện nghe nhại"], ["300 từ vựng nền tảng", "Chào hỏi, số đếm, gia đình, thời gian"], ["Mẫu câu cơ bản", "Câu hỏi, phủ định, lượng từ"], ["Thi thử HSK 1", "Đề thi chuẩn 3.0 và chữa chi tiết"]) },
  { hsk: 2, title: "HSK 2 – Sơ cấp 2", desc: "Giao tiếp đời thường tự tin với 500 từ vựng cốt lõi.", fee: "5.000.000đ",
    roadmap: road(["Củng cố nền tảng", "Ôn thanh điệu và mẫu câu HSK 1"], ["Giao tiếp đời thường", "Mua sắm, hỏi đường, hẹn gặp"], ["Ngữ pháp trọng tâm", "Câu so sánh, trợ từ, bổ ngữ đơn giản"], ["Thi thử HSK 2", "Luyện đề nghe và đọc"]) },
  { hsk: 3, title: "HSK 3 – Trung cấp 1", desc: "Nắm vững 1.000 từ, đọc viết đoạn văn tiếng Trung cơ bản.", fee: "5.400.000đ",
    roadmap: road(["Mở rộng vốn từ", "1.000 từ theo chủ đề"], ["Đọc hiểu đoạn văn", "Bài đọc ngắn, trả lời câu hỏi"], ["Viết câu và đoạn", "Sắp xếp câu, viết đoạn 80 chữ"], ["Thi thử HSK 3", "Đề đủ ba kỹ năng"]) },
  { hsk: 4, title: "HSK 4 – Trung cấp 2", desc: "2.000 từ vựng, giao tiếp & làm việc chuyên nghiệp.", fee: "8.800.000đ",
    roadmap: road(["Từ vựng 2.000 từ", "Từ nối, thành ngữ thông dụng"], ["Ngữ pháp nâng cao", "Câu chữ 把/被, bổ ngữ kết quả và xu hướng"], ["Nghe và nói công việc", "Hội thoại, thuyết trình ngắn"], ["Thi thử HSK 4", "Đề đủ ba kỹ năng, chấm viết"]) },
  { hsk: 5, title: "HSK 5 – Cao cấp 1", desc: "3.600 từ, đọc báo chí và xem phim không cần phụ đề.", fee: "12.800.000đ",
    roadmap: road(["Từ vựng 3.600 từ", "Từ trừu tượng, từ Hán Việt đối chiếu"], ["Đọc báo và văn bản dài", "Tin tức, bài luận"], ["Viết luận 150 chữ", "Cấu trúc, liên kết ý"], ["Thi thử HSK 5", "Đề đủ ba kỹ năng"]) },
  { hsk: 6, title: "HSK 6 – Cao cấp 2", desc: "5.400 từ, sử dụng tiếng Trung linh hoạt như người bản xứ.", fee: "Liên hệ",
    roadmap: road(["Từ vựng 5.400 từ", "Từ văn viết, thành ngữ, tục ngữ"], ["Nghe và đọc chuyên sâu", "Bài giảng, báo chí, văn học"], ["Viết tóm tắt và luận", "Tóm tắt 400 chữ"], ["Thi thử HSK 6", "Đề đủ ba kỹ năng"]) },
].map(c => ({ id: "course_hsk" + c.hsk, published: true, order: c.hsk, ...c }));

let ensured = false;

/** Gieo khóa học mặc định nếu CSDL chưa có (kể cả bản đã chạy thật từ trước). */
export async function ensureCourses() {
  if (ensured) return;
  if ((await repo.records.count("courses")) === 0) {
    const now = Date.now();
    await repo.records.upsertMany(DEFAULT_COURSES.map((c, i) => ({ collection: "courses", id: c.id, ownerId: null, data: { ...c, createdAt: now - i }, createdAt: now - i })));
  }
  ensured = true;
}
