import { SectionAccuracyMap } from '../types/game';

export interface ZaloLeaderboardEntry {
  name: string;
  score: number;
  capturedCount: number;
  accuracy: number;
  maxStreak: number;
  accentColor: string;
  subtitle?: string;
}

export interface ZaloReportPayload {
  lessonTitle: string;
  stageLabel?: string;
  dateStr?: string;
  modeLabel: string;
  entries: ZaloLeaderboardEntry[];
  sectionStats: SectionAccuracyMap;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawVectorMedal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rank: 1 | 2 | 3
) {
  const colors =
    rank === 1
      ? { outer: '#fbbf24', inner: '#fef08a', stroke: '#b45309', ribbon: '#ef4444' }
      : rank === 2
        ? { outer: '#cbd5e1', inner: '#f8fafc', stroke: '#475569', ribbon: '#3b82f6' }
        : { outer: '#d97706', inner: '#fed7aa', stroke: '#7c2d12', ribbon: '#10b981' };

  // Ribbons
  ctx.save();
  ctx.fillStyle = colors.ribbon;
  ctx.beginPath();
  ctx.moveTo(cx - 18, cy + 16);
  ctx.lineTo(cx - 28, cy + 52);
  ctx.lineTo(cx - 10, cy + 44);
  ctx.lineTo(cx - 2, cy + 20);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + 18, cy + 16);
  ctx.lineTo(cx + 28, cy + 52);
  ctx.lineTo(cx + 10, cy + 44);
  ctx.lineTo(cx + 2, cy + 20);
  ctx.closePath();
  ctx.fill();

  // Medal Disc
  const grad = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, 30);
  grad.addColorStop(0, colors.inner);
  grad.addColorStop(1, colors.outer);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = colors.stroke;
  ctx.stroke();

  // Rank numeral
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 26px Montserrat, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(rank), cx, cy + 2);
  ctx.restore();
}

function drawVectorStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerRadius: number,
  innerRadius: number,
  fill: string
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerRadius, cy + Math.sin(rot) * outerRadius);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerRadius, cy + Math.sin(rot) * innerRadius);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerRadius);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

/**
 * Xuất Ảnh Thẻ Vinh Danh Gửi Zalo 1 Chạm (HTML5 Canvas 1600×900px, 100% CORS-Safe vector graphics).
 * Tự động tải xuống file `Tong_Ket_Tinh_Linh_Dai_Chien.png`.
 */
export function exportZaloSummaryPng(payload: ZaloReportPayload): boolean {
  try {
    const W = 1600;
    const H = 900;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    const dateText =
      payload.dateStr ||
      new Date().toLocaleDateString('vi-VN', {
        weekday: 'long',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });

    // 1. Deep Anime JRPG Night-Sky Gradient Backdrop (100% vector, zero CORS taint!)
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#070c1c');
    bgGrad.addColorStop(0.5, '#0f1c3d');
    bgGrad.addColorStop(1, '#120a2c');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Ambient radial spotlight flares
    const flare1 = ctx.createRadialGradient(320, 140, 20, 320, 140, 520);
    flare1.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    flare1.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = flare1;
    ctx.fillRect(0, 0, W, H);

    const flare2 = ctx.createRadialGradient(1280, 180, 20, 1280, 180, 560);
    flare2.addColorStop(0, 'rgba(250, 204, 21, 0.18)');
    flare2.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = flare2;
    ctx.fillRect(0, 0, W, H);

    // Subtle decorative starfield sparkles
    const stars = [
      [110, 95, 7],
      [250, 58, 5],
      [1480, 88, 8],
      [1350, 130, 5],
      [780, 48, 6],
      [1510, 760, 7],
      [92, 810, 6],
    ];
    stars.forEach(([sx, sy, sr]) => {
      drawVectorStar(ctx, sx, sy, 4, sr, sr * 0.4, 'rgba(254, 240, 138, 0.55)');
    });

    // Outer Golden Bevel Frame
    drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 28);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
    ctx.stroke();

    drawRoundedRect(ctx, 38, 38, W - 76, H - 76, 22);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.stroke();

    // 2. Top Header Banner
    ctx.fillStyle = '#fde047';
    ctx.font = '900 22px Montserrat, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('MR. SON ENGLISH CENTER  •  TINH LINH ĐẠI CHIẾN', 72, 92);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px "Be Vietnam Pro", Montserrat, system-ui, sans-serif';
    const headerTitle = `BẢNG VINH DANH TỔNG KẾT · ${payload.modeLabel.toUpperCase()}`;
    ctx.fillText(headerTitle, 72, 148);

    // Lesson & Date pill
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '700 23px "Be Vietnam Pro", system-ui, sans-serif';
    const lessonLine = payload.stageLabel
      ? `${payload.lessonTitle}  •  ${payload.stageLabel}`
      : payload.lessonTitle;
    ctx.fillText(lessonLine.slice(0, 76), 72, 190);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 22px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(`Ngày học: ${dateText}`, W - 72, 92);

    // Divider line
    const divGrad = ctx.createLinearGradient(72, 0, W - 72, 0);
    divGrad.addColorStop(0, 'rgba(250,204,21,0.85)');
    divGrad.addColorStop(0.5, 'rgba(56,189,248,0.65)');
    divGrad.addColorStop(1, 'rgba(192,132,252,0.75)');
    ctx.fillStyle = divGrad;
    ctx.fillRect(72, 214, W - 144, 3);

    // 3. LEFT PANEL (Leaderboard / Teams Ranking — x: 72..830, y: 244..795)
    drawRoundedRect(ctx, 72, 244, 756, 550, 22);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047';
    ctx.font = '900 24px Montserrat, "Be Vietnam Pro", sans-serif';
    ctx.fillText('🏆 BẢNG XẾP HẠNG THÀNH TÍCH', 104, 292);

    const sortedEntries = [...payload.entries].sort((a, b) => b.score - a.score);
    const maxCards = Math.min(3, sortedEntries.length);
    const cardStartY = 320;
    const cardH = maxCards === 1 ? 210 : maxCards === 2 ? 195 : 138;
    const cardGap = 20;

    sortedEntries.slice(0, 3).forEach((entry, idx) => {
      const y = cardStartY + idx * (cardH + cardGap);
      const isWinner = idx === 0;

      drawRoundedRect(ctx, 100, y, 700, cardH, 18);
      ctx.fillStyle = isWinner
        ? 'rgba(250, 204, 21, 0.14)'
        : 'rgba(30, 41, 59, 0.72)';
      ctx.fill();
      ctx.lineWidth = isWinner ? 3 : 1.5;
      ctx.strokeStyle = isWinner ? '#facc15' : 'rgba(148, 163, 184, 0.4)';
      ctx.stroke();

      // Medal
      drawVectorMedal(ctx, 152, y + cardH / 2 - 6, ((idx + 1) as 1 | 2 | 3));

      // Team Name & Subtitle
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 30px "Be Vietnam Pro", Montserrat, sans-serif';
      ctx.fillText(entry.name, 206, y + 54);

      if (entry.subtitle) {
        ctx.fillStyle = entry.accentColor || '#7dd3fc';
        ctx.font = '700 18px "Be Vietnam Pro", sans-serif';
        ctx.fillText(entry.subtitle, 206, y + 84);
      }

      // Stats Row
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 20px "Be Vietnam Pro", sans-serif';
      ctx.fillText(
        `Tinh linh bắt được: ${entry.capturedCount}   •   Độ chính xác: ${entry.accuracy}%   •   Max Combo: x${entry.maxStreak}`,
        206,
        y + cardH - 30
      );

      // Big Score on Right
      ctx.textAlign = 'right';
      ctx.fillStyle = isWinner ? '#fde047' : '#38bdf8';
      ctx.font = '900 44px Montserrat, system-ui, sans-serif';
      ctx.fillText(entry.score.toLocaleString('vi-VN'), 772, y + 66);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '800 16px Montserrat, sans-serif';
      ctx.fillText('ĐIỂM', 772, y + 94);
    });

    // 4. RIGHT PANEL (Skill / Section Accuracy Breakdown — x: 856..1528, y: 244..795)
    drawRoundedRect(ctx, 856, 244, 672, 550, 22);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '900 24px Montserrat, "Be Vietnam Pro", sans-serif';
    ctx.fillText('📊 THỐNG KÊ TỶ LỆ ĐÚNG THEO KỸ NĂNG', 888, 292);

    const skillEntries = Object.entries(payload.sectionStats)
      .filter(([, s]) => s.total > 0)
      .map(([section, s]) => ({
        section,
        correct: s.correct,
        total: s.total,
        pct: Math.round((s.correct / Math.max(1, s.total)) * 100),
      }))
      .sort((a, b) => a.pct - b.pct); // Put lowest / needs-review first or clear order

    if (skillEntries.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 22px "Be Vietnam Pro", sans-serif';
      ctx.fillText('Chưa có dữ liệu thống kê câu hỏi trong trận này.', 888, 360);
    } else {
      const visibleSkills = skillEntries.slice(0, 6);
      const rowStartY = 330;
      const rowStep = 72;

      visibleSkills.forEach((sk, i) => {
        const ry = rowStartY + i * rowStep;
        const needsReview = sk.pct < 70;
        const barColor =
          sk.pct >= 85 ? '#34d399' : sk.pct >= 70 ? '#38bdf8' : '#fb7185';

        ctx.textAlign = 'left';
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 21px "Be Vietnam Pro", sans-serif';
        const labelStr =
          sk.section.length > 26 ? `${sk.section.slice(0, 25)}…` : sk.section;
        ctx.fillText(labelStr, 888, ry);

        ctx.textAlign = 'right';
        ctx.fillStyle = barColor;
        ctx.font = '900 21px "Be Vietnam Pro", Montserrat, sans-serif';
        const rightText = needsReview
          ? `${sk.pct}% (${sk.correct}/${sk.total}) — Cần ôn thêm`
          : `${sk.pct}% (${sk.correct}/${sk.total})`;
        ctx.fillText(rightText, 1496, ry);

        // Progress Bar Track
        drawRoundedRect(ctx, 888, ry + 12, 608, 18, 9);
        ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
        ctx.fill();

        // Progress Bar Fill
        const fillW = Math.max(18, Math.round((608 * sk.pct) / 100));
        drawRoundedRect(ctx, 888, ry + 12, fillW, 18, 9);
        ctx.fillStyle = barColor;
        ctx.fill();
      });

      // Summary Recommendation Banner at bottom of right panel
      const weakSkills = skillEntries.filter((s) => s.pct < 70).map((s) => s.section);
      drawRoundedRect(ctx, 888, 718, 608, 52, 12);
      ctx.fillStyle =
        weakSkills.length > 0
          ? 'rgba(244, 63, 94, 0.16)'
          : 'rgba(16, 185, 129, 0.16)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle =
        weakSkills.length > 0
          ? 'rgba(251, 113, 133, 0.65)'
          : 'rgba(52, 211, 153, 0.65)';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = weakSkills.length > 0 ? '#fda4af' : '#6ee7b7';
      ctx.font = '800 18px "Be Vietnam Pro", sans-serif';
      const advice =
        weakSkills.length > 0
          ? `📌 Gợi ý ôn tập: ${weakSkills.slice(0, 2).join(', ')}`
          : '✨ Tuyệt vời! Cả lớp nắm vững toàn bộ các dạng bài hôm nay!';
      ctx.fillText(advice.slice(0, 56), 906, 750);
    }

    // 5. Footer Watermark
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
    ctx.font = '700 18px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(
      'Tinh Linh Đại Chiến: Quiz Catcher  •  Báo cáo học tập gửi phụ huynh & lớp học qua Zalo',
      W / 2,
      838
    );

    // 6. Export 100% CORS-safe PNG Download
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'Tong_Ket_Tinh_Linh_Dai_Chien.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}
