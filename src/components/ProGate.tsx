"use client";

interface ProGateProps {
  title: string;
  description: string;
  onGoPricing: () => void;
}

export default function ProGate({ title, description, onGoPricing }: ProGateProps) {
  return (
    <div className="pro-lock-card">
      <div className="pro-lock-icon">🔒</div>
      <div className="pro-lock-body">
        <div className="pro-lock-title">
          <span className="pro-badge">PRO</span> {title}
        </div>
        <p className="pro-lock-desc">{description}</p>
      </div>
      <button type="button" className="btn btn-primary" onClick={onGoPricing}>
        Mở khóa Pro
      </button>
    </div>
  );
}
