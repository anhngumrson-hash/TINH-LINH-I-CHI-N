import { RegionInfo } from '../types/game';

/**
 * 4 Vùng đất Anime độc lập hoàn toàn với bộ đề kiểm tra.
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
    accentColor: '#10B981',
    secondaryColor: '#34D399',
    glowRgba: 'rgba(16, 185, 129, 0.45)',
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
    accentColor: '#FACC15',
    secondaryColor: '#A855F7',
    glowRgba: 'rgba(250, 204, 21, 0.42)',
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
    glowRgba: 'rgba(56, 189, 248, 0.45)',
    bgKey: 'glacier',
    bgmTrack: 'battle_glacier',
  },
  {
    id: 'temple',
    name: 'Đền Cổ Tinh Không',
    subtitle: 'Bản đồ săn Tinh Linh Hệ Lửa & Tinh Không',
    element: 'cosmic',
    elementLabel: 'Hệ Lửa / Tinh Không',
    description:
      'Thánh địa lơ lửng giữa dải ngân hà — lãnh địa của Hỏa Tinh Sư, Ngân Hà Linh Miêu và Boss Tinh Không Phượng Hoàng.',
    accentColor: '#F97316',
    secondaryColor: '#A855F7',
    glowRgba: 'rgba(168, 85, 247, 0.48)',
    bgKey: 'temple',
    bgmTrack: 'battle_temple',
  },
];

export const REGION_MAP = Object.fromEntries(
  REGIONS.map((r) => [r.id, r])
) as Record<RegionInfo['id'], RegionInfo>;
