"use client";

import { useState } from "react";
import { useLicense } from "@/lib/useLicense";
import {
  CHECKOUT_URL,
  clearLicense,
  saveLicense,
} from "@/lib/license";

// Chỉnh giá tại đây
const PRICE_MONTHLY = "99.000đ";
const PRICE_LIFETIME = "399.000đ";

const FREE_FEATURES = [
  "Dạy Thuật toán & Java Collections (5 chương, quiz, bài tập)",
  "Mô phỏng thuật toán từng bước (5 mẫu)",
  "16 bài luyện tập, gợi ý từng bước, streak và ôn ngắt quãng",
  "Săn Bug Production (5 case)",
  "Kho Q&A Java, Lộ trình, Dashboard thị trường",
  "Phỏng vấn thử tối đa 5 câu/buổi",
  "So khớp CV với JD (chấm điểm + kỹ năng thiếu)",
];

const PRO_FEATURES = [
  "Mọi thứ trong bản Free",
  "Phỏng vấn thử tối đa 20 câu/buổi + báo cáo In/PDF",
  "Kế hoạch 7 ngày bù kỹ năng thiếu từ CV vs JD",
  "Kế hoạch ôn tập 7–30 ngày theo ngày phỏng vấn, xuất PDF",
  "Ưu tiên nhận nội dung và tính năng mới",
];

export default function PricingTab() {
  const { isPro, setIsPro } = useLicense();
  const [key, setKey] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const activate = () => {
    if (saveLicense(key)) {
      setIsPro(true);
      setMsg({ ok: true, text: "Kích hoạt Pro thành công. Cảm ơn bạn!" });
      setKey("");
    } else {
      setMsg({
        ok: false,
        text: "Key không hợp lệ. Định dạng đúng: JIA-XXXX-XXXX-XXXX",
      });
    }
  };

  const deactivate = () => {
    clearLicense();
    setIsPro(false);
    setMsg({ ok: true, text: "Đã gỡ key khỏi trình duyệt này." });
  };

  return (
    <div className="pricing-container">
      <div className="academy-banner">
        <div>
          <div className="academy-kicker">💎 JAVA INTERVIEW PRO</div>
          <h2 className="algo-overview-title">
            Học miễn phí, nâng cấp khi cần luyện phỏng vấn nghiêm túc
          </h2>
          <p className="algo-overview-subtitle">
            Toàn bộ nền tảng học vẫn miễn phí. Gói Pro dành cho người có lịch
            phỏng vấn sắp tới và cần báo cáo, kế hoạch ôn tập cá nhân hóa.
          </p>
        </div>
        <div className="practice-progress-pill">
          <span>Trạng thái:</span>
          <strong>{isPro ? "PRO đã kích hoạt" : "Free"}</strong>
        </div>
      </div>

      <div className="pricing-grid">
        <div className="price-card">
          <div className="price-name">Free</div>
          <div className="price-amount">0đ</div>
          <ul className="price-list">
            {FREE_FEATURES.map((f) => (
              <li key={f}>✓ {f}</li>
            ))}
          </ul>
        </div>

        <div className="price-card featured">
          <div className="price-ribbon">Khuyên dùng</div>
          <div className="price-name">
            <span className="pro-badge">PRO</span> Pro
          </div>
          <div className="price-amount">
            {PRICE_LIFETIME} <small>trọn đời</small>
          </div>
          <div className="price-alt">hoặc {PRICE_MONTHLY}/tháng</div>
          <ul className="price-list">
            {PRO_FEATURES.map((f) => (
              <li key={f}>✓ {f}</li>
            ))}
          </ul>
          <a
            className="btn btn-primary price-cta"
            href={CHECKOUT_URL || "#license"}
            target={CHECKOUT_URL ? "_blank" : undefined}
            rel="noreferrer"
          >
            Mua Pro
          </a>
          {!CHECKOUT_URL && process.env.NODE_ENV !== "production" && (
            <p className="algo-mins">
              (Dev) Chưa đặt NEXT_PUBLIC_CHECKOUT_URL nên nút Mua đang trỏ nội bộ.
            </p>
          )}
        </div>
      </div>

      <div className="mock-setup-card" id="license">
        <h4 className="practice-sec-title">🔑 Kích hoạt license key</h4>
        <p className="algo-overview-subtitle">
          Sau khi mua, bạn nhận key dạng <code>JIA-XXXX-XXXX-XXXX</code> qua
          email. Key được lưu trên trình duyệt này.
        </p>
        <div className="ai-key-row">
          <input
            type="text"
            className="practice-search-input"
            placeholder="JIA-XXXX-XXXX-XXXX"
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
          <button type="button" className="btn btn-primary" onClick={activate}>
            Kích hoạt
          </button>
          {isPro && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={deactivate}
            >
              Gỡ key
            </button>
          )}
        </div>
        {msg && (
          <div
            className={`bughunt-feedback ${msg.ok ? "correct" : "wrong"}`}
          >
            {msg.text}
          </div>
        )}
      </div>
    </div>
  );
}
