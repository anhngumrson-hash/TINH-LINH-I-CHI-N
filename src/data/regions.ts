import { RegionInfo } from '../types/game';

/**
 * 6 Vùng đất Anime độc lập hoàn toàn với bộ đề kiểm tra (54 loài Tinh Linh / 108 hình thái).
 * Giáo viên/học sinh chọn Lớp & Bài kiểm tra trước, sau đó tự do vào bất kỳ vùng đất nào để săn Tinh Linh!
 */
export const REGIONS: RegionInfo[] = [
  {
    id: 'forest',
    name: 'Đảo Rừng Nguyên Sinh',
    subtitle: 'Bản đồ săn Tinh Linh Hệ Thảo',
    element: 'grass',
    elementLabel: 'Hệ Thảo',
    description:
      'Khu rừng cổ đại tỏa ánh sáng ngọc lục bảo — nơi cư ngụ của Mộc Nha Miêu, Phong Diệp Điệp và Boss Cổ Mộc Long Vương.',
    accentColor: '#22C55E',
    secondaryColor: '#4ADE80',
    glowRgba: 'rgba(34, 197, 94, 0.46)',
    bgKey: 'forest',
    bgmTrack: 'battle_forest',
  },
  {
    id: 'cyber',
    name: 'Thành Phố Tân Kỹ Thuật',
    subtitle: 'Bản đồ săn Tinh Linh Hệ Lôi',
    element: 'electric',
    elementLabel: 'Hệ Lôi',
    description:
      'Đô thị ánh điện rực rỡ giữa bầu trời đêm — nơi xuất hiện Điện Hồ Ly, Lôi Giáp Ưng và Boss Lôi Đế Kỵ Sĩ.',
    accentColor: '#EAB308',
    secondaryColor: '#FACC15',
    glowRgba: 'rgba(234, 179, 8, 0.45)',
    bgKey: 'cyber',
    bgmTrack: 'battle_cyber',
  },
  {
    id: 'glacier',
    name: 'Đỉnh Tuyết Vĩnh Cửu',
    subtitle: 'Bản đồ săn Tinh Linh Hệ Băng',
    element: 'ice',
    elementLabel: 'Hệ Băng',
    description:
      'Đỉnh núi pha lê băng giá dưới cực quang xanh lam — địa bàn của Băng Tuyết Thố, Hàn Tinh Cú Vương và Boss Băng Hà Cự Long.',
    accentColor: '#38BDF8',
    secondaryColor: '#818CF8',
    glowRgba: 'rgba(56, 189, 248, 0.46)',
    bgKey: 'glacier',
    bgmTrack: 'battle_glacier',
  },
  {
    id: 'temple',
    name: 'Đền Cổ Tinh Không',
    subtitle: 'Bản đồ săn Tinh Linh Hệ Tinh Không',
    element: 'cosmic',
    elementLabel: 'Hệ Tinh Không',
    description:
      'Thánh địa lơ lửng giữa dải ngân hà — lãnh địa của Hỏa Tinh Sư, Ngân Hà Linh Miêu và Boss Thiên Long Chòm Sao.',
    accentColor: '#A855F7',
    secondaryColor: '#C084FC',
    glowRgba: 'rgba(168, 85, 247, 0.48)',
    bgKey: 'temple',
    bgmTrack: 'battle_temple',
  },
  {
    id: 'volcano',
    name: 'Thung Lũng Hỏa Sơn',
    subtitle: 'Bản đồ săn Tinh Linh Hệ Hỏa',
    element: 'fire',
    elementLabel: 'Hệ Hỏa',
    description:
      'Thung lũng núi lửa rực chảy dòng dung nham rực lửa — nơi trú ngụ của Hỏa Hồ Ly Nhỏ, Xích Long Nhỏ và Boss Thái Dương Chu Tước Thần.',
    accentColor: '#F97316',
    secondaryColor: '#FB923C',
    glowRgba: 'rgba(249, 115, 22, 0.48)',
    bgKey: 'volcano',
    bgmTrack: 'battle_volcano',
  },
  {
    id: 'ocean',
    name: 'Vương Quốc Đại Dương',
    subtitle: 'Bản đồ săn Tinh Linh Hệ Thủy',
    element: 'water',
    elementLabel: 'Hệ Thủy',
    description:
      'Cung điện san hô pha lê dưới đáy biển xanh biếc — địa bàn của Cá Heo Bong Bóng, Hải Mã Ngọc Bích và Boss Cự Kình Hải Thần Vương.',
    accentColor: '#0EA5E9',
    secondaryColor: '#38BDF8',
    glowRgba: 'rgba(14, 165, 233, 0.48)',
    bgKey: 'ocean',
    bgmTrack: 'battle_ocean',
  },
];

export const REGION_MAP = Object.fromEntries(
  REGIONS.map((r) => [r.id, r])
) as Record<RegionInfo['id'], RegionInfo>;
