import { ActiveTestSelection, QuestionItem } from '../types/game';

/**
 * Ngân hàng đề Tiếng Anh mẫu mặc định (dự phòng khi chưa đặt file /assets/data/questions.csv):
 * - Lớp 9SE1 -> "Ôn tập Unit 4, 5, 6, 7, 8" (16 câu trọn gói đủ các dạng: Trắc nghiệm, Phrasal Verbs, Viết lại câu, Tìm lỗi sai, Word Form)
 * - Lớp 7A (Global Success) -> "Ôn tập Tổng hợp Học kỳ 2"
 * - Lớp 5A (Global Success) -> "Ôn tập Từ vựng & Giao tiếp"
 */
export const DEFAULT_QUESTIONS: QuestionItem[] = [
  // ==================== LỚP 9SE1 · ÔN TẬP UNIT 4, 5, 6, 7, 8 (TRỌN GÓI LIỀN MẠCH) ====================
  {
    id: '9se1_rev_01',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 4 • Trắc nghiệm',
    difficulty: 1,
    question: 'In the past, people in Viet Nam often lived in ______ families with three or four generations.',
    optionA: 'extended',
    optionB: 'nuclear',
    optionC: 'portable',
    optionD: 'domestic',
    correctIndex: 0,
    explanation: '"Extended family" là đại gia đình nhiều thế hệ sống chung (Unit 4 – Remembering the Past).',
  },
  {
    id: '9se1_rev_02',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 5 • Phrasal Verbs',
    difficulty: 1,
    question: 'We had to ______ the camping trip to Ba Vi National Park because of the heavy storm.',
    optionA: 'put off',
    optionB: 'look up',
    optionC: 'turn on',
    optionD: 'take after',
    correctIndex: 0,
    explanation: '"Put off" = postpone (trì hoãn) — cụm động từ trọng tâm thường gặp trong đề thi lớp 9.',
  },
  {
    id: '9se1_rev_03',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 6 • Trắc nghiệm',
    difficulty: 1,
    question: 'Vietnamese teenagers today have more freedom to ______ their own career paths than before.',
    optionA: 'pursue',
    optionB: 'replace',
    optionC: 'memorise',
    optionD: 'depend',
    correctIndex: 0,
    explanation: '"Pursue a career / path" nghĩa là theo đuổi sự nghiệp / con đường (Unit 6 – Vietnamese Lifestyle).',
  },
  {
    id: '9se1_rev_04',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 7 • Trắc nghiệm',
    difficulty: 1,
    question: 'Ha Long Bay is one of the most famous natural ______ in Viet Nam.',
    optionA: 'wonders',
    optionB: 'schedules',
    optionC: 'passengers',
    optionD: 'souvenirs',
    correctIndex: 0,
    explanation: '"Natural wonders" nghĩa là kỳ quan thiên nhiên (Unit 7 – Natural Wonders of the World).',
  },
  {
    id: '9se1_rev_05',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 8 • Trắc nghiệm',
    difficulty: 1,
    question: 'We booked a ______ holiday so that flights, hotel, and meals were all included.',
    optionA: 'package',
    optionB: 'domestic',
    optionC: 'self-guided',
    optionD: 'smooth',
    correctIndex: 0,
    explanation: '"Package holiday" là kỳ nghỉ trọn gói bao gồm vé máy bay, khách sạn và ăn uống (Unit 8 – Tourism).',
  },
  {
    id: '9se1_rev_06',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 8 • Trắc nghiệm',
    difficulty: 1,
    question: 'The tour guide ______ showed us around Hoi An Ancient Town spoke fluent English.',
    optionA: 'which',
    optionB: 'who',
    optionC: 'whose',
    optionD: 'where',
    correctIndex: 1,
    explanation: 'Đại từ quan hệ thay cho danh từ chỉ người "The tour guide" làm chủ ngữ -> dùng "who".',
  },
  {
    id: '9se1_rev_07',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 5 • Phrasal Verbs',
    difficulty: 2,
    question: 'Before visiting a new country, tourists should ______ local customs and traditions online.',
    optionA: 'find out about',
    optionB: 'run out of',
    optionC: 'cut down on',
    optionD: 'get over with',
    correctIndex: 0,
    explanation: '"Find out about" nghĩa là tìm hiểu thông tin về điều gì đó.',
  },
  {
    id: '9se1_rev_08',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 7 • Viết lại câu',
    difficulty: 2,
    question: '"Are you going to visit Phong Nha Cave next month?" Nam asked Mai. => Nam asked Mai ______.',
    optionA: 'if she was going to visit Phong Nha Cave the following month',
    optionB: 'if was she going to visit Phong Nha Cave next month',
    optionC: 'whether she is going to visit Phong Nha Cave the next month',
    optionD: 'that she was going to visit Phong Nha Cave the following month',
    correctIndex: 0,
    explanation: 'Câu tường thuật Yes/No: S + asked + O + if/whether + S + V (lùi thì "are going" -> "was going", đổi "next month" -> "the following month").',
  },
  {
    id: '9se1_rev_09',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 8 • Viết lại câu',
    difficulty: 2,
    question: 'That is the homestay. Its view overlooks the terraced rice fields in Sa Pa. => That is the homestay ______.',
    optionA: 'whose view overlooks the terraced rice fields in Sa Pa',
    optionB: 'which view overlooks the terraced rice fields in Sa Pa',
    optionC: 'who view overlooks the terraced rice fields in Sa Pa',
    optionD: 'where its view overlooks the terraced rice fields in Sa Pa',
    correctIndex: 0,
    explanation: 'Dùng đại từ quan hệ sở hữu "whose + danh từ" ("whose view") để thay cho "Its view".',
  },
  {
    id: '9se1_rev_10',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 7 • Tìm lỗi sai',
    difficulty: 2,
    question: 'The guide [A] asked us [B] if [C] did we see any rare animals [D] in the national park.',
    optionA: 'asked us',
    optionB: 'if',
    optionC: 'did we see',
    optionD: 'in the national park',
    correctIndex: 2,
    explanation: 'Lỗi ở [C]: Trong câu tường thuật không đảo trợ động từ "did" lên trước chủ ngữ. Sửa "did we see" thành "we saw".',
  },
  {
    id: '9se1_rev_11',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 8 • Tìm lỗi sai',
    difficulty: 2,
    question: 'The museum [A] who we [B] visited last Sunday [C] has an amazing collection [D] of ancient ceramics.',
    optionA: 'who',
    optionB: 'visited last Sunday',
    optionC: 'has an amazing collection',
    optionD: 'of ancient ceramics',
    correctIndex: 0,
    explanation: 'Lỗi ở [A]: "The museum" là danh từ chỉ vật/địa điểm làm tân ngữ cho "visited" -> phải dùng "which" hoặc "that", không dùng "who".',
  },
  {
    id: '9se1_rev_12',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 7 • Word Form',
    difficulty: 2,
    question: 'Strict laws are necessary for the ______ of endangered coral reefs. (CONSERVE)',
    optionA: 'conservation',
    optionB: 'conserve',
    optionC: 'conservative',
    optionD: 'conservatively',
    correctIndex: 0,
    explanation: 'Sau mạo từ "the" và trước giới từ "of" cần danh từ -> "conservation" (sự bảo tồn).',
  },
  {
    id: '9se1_rev_13',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 8 • Word Form',
    difficulty: 2,
    question: 'Local people in Hoi An are famous for their warmth and ______. (HOSPITAL)',
    optionA: 'hospitality',
    optionB: 'hospitable',
    optionC: 'hospitalize',
    optionD: 'hospitably',
    correctIndex: 0,
    explanation: 'Cấu trúc song song "their warmth and + danh từ" -> "hospitality" (lòng hiếu khách).',
  },
  {
    id: '9se1_rev_14',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 7 • Viết lại câu',
    difficulty: 3,
    question: '"Does Mount Fansipan have the highest peak in Indochina?" the tourist asked the guide. => The tourist asked the guide ______.',
    optionA: 'whether Mount Fansipan had the highest peak in Indochina',
    optionB: 'if Mount Fansipan has the highest peak in Indochina',
    optionC: 'whether did Mount Fansipan have the highest peak in Indochina',
    optionD: 'if Mount Fansipan having the highest peak in Indochina',
    correctIndex: 0,
    explanation: 'Tường thuật câu hỏi Yes/No với "Does": bỏ trợ động từ "does", đưa về trật tự khẳng định và lùi thì Hiện tại đơn -> Quá khứ đơn ("had").',
  },
  {
    id: '9se1_rev_15',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 7 • Tìm lỗi sai',
    difficulty: 3,
    question: 'Although [A] the weather was [B] extremely cold, [C] but the explorers still reached [D] the mountain peak.',
    optionA: 'the weather was',
    optionB: 'extremely cold',
    optionC: 'but',
    optionD: 'the mountain peak',
    correctIndex: 2,
    explanation: 'Lỗi ở [C]: Đã dùng "Although" (mặc dù) thì tuyệt đối không dùng thêm "but" trong cùng một câu.',
  },
  {
    id: '9se1_rev_16',
    className: 'Lớp 9SE1',
    testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
    section: 'Unit 8 • Word Form',
    difficulty: 3,
    question: 'We had an ______ boat trip along the Mekong Delta last summer. (FORGET)',
    optionA: 'forgettable',
    optionB: 'unforgettable',
    optionC: 'forgetful',
    optionD: 'unforgettably',
    correctIndex: 1,
    explanation: 'Trước danh từ "boat trip" cần tính từ mang nghĩa tích cực "không thể nào quên" -> "unforgettable".',
  },

  // ==================== LỚP 7A (GLOBAL SUCCESS) · ÔN TẬP TỔNG HỢP HỌC KỲ 2 ====================
  {
    id: '7a_rev_01',
    className: 'Lớp 7A (Global Success)',
    testName: 'Ôn tập Tổng hợp Học kỳ 2',
    section: 'Từ vựng • Energy',
    difficulty: 1,
    question: 'Solar energy and wind energy are examples of ______ energy sources.',
    optionA: 'renewable',
    optionB: 'non-renewable',
    optionC: 'limited',
    optionD: 'polluted',
    correctIndex: 0,
    explanation: 'Năng lượng mặt trời và gió là nguồn năng lượng tái tạo ("renewable energy sources" – Global Success 7).',
  },
  {
    id: '7a_rev_02',
    className: 'Lớp 7A (Global Success)',
    testName: 'Ôn tập Tổng hợp Học kỳ 2',
    section: 'Ngữ pháp • V-ing',
    difficulty: 1,
    question: 'My sister enjoys ______ English songs in her free time.',
    optionA: 'listen to',
    optionB: 'to listen',
    optionC: 'listening to',
    optionD: 'listened to',
    correctIndex: 2,
    explanation: 'Sau động từ chỉ sở thích "enjoy" ta luôn dùng V-ing: "enjoy listening to".',
  },
  {
    id: '7a_rev_03',
    className: 'Lớp 7A (Global Success)',
    testName: 'Ôn tập Tổng hợp Học kỳ 2',
    section: 'Viết lại câu',
    difficulty: 2,
    question: 'The film was very gripping, so we watched it until the end. => Because ______.',
    optionA: 'the film was very gripping, we watched it until the end',
    optionB: 'the film was very gripping, so we watched it until the end',
    optionC: 'of the film was gripping, we watched it until the end',
    optionD: 'we watched it until the end, the film was gripping',
    correctIndex: 0,
    explanation: 'Chuyển từ "so" sang "Because": đưa "Because" lên mệnh đề nguyên nhân và bỏ "so" ở mệnh đề kết quả.',
  },
  {
    id: '7a_rev_04',
    className: 'Lớp 7A (Global Success)',
    testName: 'Ôn tập Tổng hợp Học kỳ 2',
    section: 'Tìm lỗi sai',
    difficulty: 2,
    question: 'You [A] shouldn’t [B] to eat too much fast food [C] because it is harmful [D] for your health.',
    optionA: 'shouldn’t',
    optionB: 'to eat',
    optionC: 'because it is harmful',
    optionD: 'for your health',
    correctIndex: 1,
    explanation: 'Lỗi ở [B]: Sau động từ khuyết thiếu "should/shouldn’t" dùng động từ nguyên mẫu không "to" ("eat").',
  },
  {
    id: '7a_rev_05',
    className: 'Lớp 7A (Global Success)',
    testName: 'Ôn tập Tổng hợp Học kỳ 2',
    section: 'Word Form',
    difficulty: 3,
    question: 'Students join volunteer activities to help the local ______. (COMMUNE)',
    optionA: 'community',
    optionB: 'communicate',
    optionC: 'communicative',
    optionD: 'communicator',
    correctIndex: 0,
    explanation: 'Cụm từ chuẩn "local community" (cộng đồng địa phương – Unit Community Service).',
  },
  {
    id: '7a_rev_06',
    className: 'Lớp 7A (Global Success)',
    testName: 'Ôn tập Tổng hợp Học kỳ 2',
    section: 'Thì động từ',
    difficulty: 2,
    question: 'Last weekend, my family ______ Ha Long Bay and took many photos.',
    optionA: 'visit',
    optionB: 'visits',
    optionC: 'visited',
    optionD: 'visiting',
    correctIndex: 2,
    explanation: 'Dấu hiệu quá khứ "Last weekend" -> chia thì Quá khứ đơn "visited".',
  },

  // ==================== LỚP 5A (GLOBAL SUCCESS) · TỪ VỰNG & GIAO TIẾP ====================
  {
    id: '5a_u1_01',
    className: 'Lớp 5A (Global Success)',
    testName: 'Ôn tập Từ vựng & Giao tiếp',
    section: 'Từ vựng • Animals',
    difficulty: 1,
    question: 'What animal has a very long neck and eats leaves from tall trees?',
    optionA: 'Elephant',
    optionB: 'Giraffe',
    optionC: 'Monkey',
    optionD: 'Tiger',
    correctIndex: 1,
    explanation: '"Giraffe" là con hươu cao cổ — loài vật có cổ rất dài và ăn lá trên cây cao.',
  },
  {
    id: '5a_u1_02',
    className: 'Lớp 5A (Global Success)',
    testName: 'Ôn tập Từ vựng & Giao tiếp',
    section: 'Từ vựng • Daily Routine',
    difficulty: 1,
    question: 'I usually ______ my teeth at six thirty every morning.',
    optionA: 'wash',
    optionB: 'brush',
    optionC: 'watch',
    optionD: 'play',
    correctIndex: 1,
    explanation: 'Cụm từ đúng là "brush my teeth" (đánh răng).',
  },
  {
    id: '5a_u1_03',
    className: 'Lớp 5A (Global Success)',
    testName: 'Ôn tập Từ vựng & Giao tiếp',
    section: 'Giao tiếp • Frequency',
    difficulty: 2,
    question: 'How often do you have English? — I have it ______ a week: Monday, Wednesday, and Friday.',
    optionA: 'once',
    optionB: 'twice',
    optionC: 'three times',
    optionD: 'four times',
    correctIndex: 2,
    explanation: 'Thứ Hai, Thứ Tư và Thứ Sáu là 3 buổi mỗi tuần ("three times a week").',
  },
  {
    id: '5a_u1_04',
    className: 'Lớp 5A (Global Success)',
    testName: 'Ôn tập Từ vựng & Giao tiếp',
    section: 'Giao tiếp • Directions',
    difficulty: 3,
    question: 'Excuse me, how can I get to the post office? — Go straight ahead and ______ at the traffic lights.',
    optionA: 'turn left',
    optionB: 'climb up',
    optionC: 'sit down',
    optionD: 'wake up',
    correctIndex: 0,
    explanation: 'Mẫu câu chỉ đường Global Success 5: "Go straight ahead and turn left/right".',
  },
];

export const DEFAULT_ACTIVE_SELECTION: ActiveTestSelection = {
  className: 'Lớp 9SE1',
  testName: 'Ôn tập Unit 4, 5, 6, 7, 8',
};

export function getSelectionKey(selection: ActiveTestSelection): string {
  return `${selection.className}::${selection.testName}`;
}

/**
 * Lấy trọn gói toàn bộ câu hỏi của Bài kiểm tra đang chọn (không chia cắt theo phần).
 */
export function filterQuestionsBySelection(
  bank: QuestionItem[],
  selection: ActiveTestSelection
): QuestionItem[] {
  const byClass = bank.filter((q) => q.className === selection.className);
  const byTest = byClass.filter((q) => q.testName === selection.testName);

  if (byTest.length > 0) return byTest;
  if (byClass.length > 0) return byClass;
  return bank.length > 0 ? bank : DEFAULT_QUESTIONS;
}

export function getQuestionOptions(q: QuestionItem): [string, string, string, string] {
  return [q.optionA, q.optionB, q.optionC, q.optionD];
}

/**
 * Bộ phân tích CSV chuẩn RFC-4180 (UTF-8):
 * Xử lý chính xác dấu ngoặc kép "...", dấu phẩy bên trong câu hỏi/đáp án,
 * dấu ngoặc kép lồng nhau "" và cả xuống dòng bên trong ô trích dẫn.
 */
export function parseCsvRowsRFC4180(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\r') {
        if (text[i + 1] === '\n') i++;
        row.push(field.trim());
        if (row.some((cell) => cell.length > 0)) rows.push(row);
        row = [];
        field = '';
      } else if (ch === '\n') {
        row.push(field.trim());
        if (row.some((cell) => cell.length > 0)) rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

function parseCorrectIndex(raw: unknown): 0 | 1 | 2 | 3 | -1 {
  const s = String(raw ?? '').trim().toUpperCase();
  if (s === '0' || s === 'A') return 0;
  if (s === '1' || s === 'B') return 1;
  if (s === '2' || s === 'C') return 2;
  if (s === '3' || s === 'D') return 3;
  return -1;
}

function parseDifficulty(raw: unknown): 1 | 2 | 3 {
  const n = Number(raw);
  if (n === 2) return 2;
  if (n === 3) return 3;
  return 1;
}

/**
 * Chuyển đổi chuỗi '\n' (2 ký tự) trong passage / transcript thành ký tự xuống dòng thật.
 */
export function decodeMultilineText(raw?: string): string | undefined {
  if (!raw) return undefined;
  const normalized = raw
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n')
    .trim();
  return normalized.length > 0 ? normalized : undefined;
}

/**
 * Cơ chế kế thừa thông minh theo groupId:
 * Nếu nhiều câu hỏi cùng groupId (trong cùng Lớp + Bài kiểm tra) và giáo viên chỉ dán
 * passage / audioUrl / transcript ở câu đầu tiên của nhóm, các câu còn lại tự động kế thừa.
 */
export function applyGroupInheritance(questions: QuestionItem[]): QuestionItem[] {
  const groupCache = new Map<
    string,
    { passage?: string; audioUrl?: string; transcript?: string }
  >();

  return questions.map((q) => {
    const groupId = q.groupId?.trim() || undefined;
    const passage = decodeMultilineText(q.passage);
    const audioUrl = q.audioUrl?.trim() || undefined;
    const transcript = decodeMultilineText(q.transcript);

    if (!groupId) {
      return {
        ...q,
        groupId: undefined,
        passage,
        audioUrl,
        transcript,
      };
    }

    const scopeKey = `${q.className}::${q.testName}::${groupId}`;
    const cached = groupCache.get(scopeKey) || {};

    const resolvedPassage = passage ?? cached.passage;
    const resolvedAudioUrl = audioUrl ?? cached.audioUrl;
    const resolvedTranscript = transcript ?? cached.transcript;

    groupCache.set(scopeKey, {
      passage: resolvedPassage,
      audioUrl: resolvedAudioUrl,
      transcript: resolvedTranscript,
    });

    return {
      ...q,
      groupId,
      passage: resolvedPassage,
      audioUrl: resolvedAudioUrl,
      transcript: resolvedTranscript,
    };
  });
}

/**
 * Chuẩn hóa CSV 12 cột & 16 cột (Reading + Listening):
 * id,className,testName,section,difficulty,question,optionA,optionB,optionC,optionD,correctIndex,explanation,groupId,passage,audioUrl,transcript
 * (Tương thích ngược 100% với file CSV 12 cột & 9 cột cũ)
 */
export function parseQuestionsFromCsv(raw: string): { questions: QuestionItem[]; error?: string } {
  const rows = parseCsvRowsRFC4180(raw);
  if (rows.length < 2) {
    return { questions: [], error: 'File CSV cần có dòng tiêu đề và ít nhất 1 câu hỏi.' };
  }

  const header = rows[0].map((h) => h.toLowerCase().trim());
  const is12PlusCol =
    header.includes('classname') ||
    header.includes('testname') ||
    header.includes('groupid') ||
    header.length >= 12;

  const findHeaderCol = (names: string[], fallbackIdx: number): number => {
    for (const name of names) {
      const idx = header.indexOf(name);
      if (idx !== -1) return idx;
    }
    return fallbackIdx;
  };

  const colId = findHeaderCol(['id', 'qid'], 0);
  const colClass = findHeaderCol(['classname', 'class', 'lop', 'lớp'], 1);
  const colTest = findHeaderCol(['testname', 'test', 'topic', 'bai'], 2);
  const colSection = findHeaderCol(['section', 'part', 'dangbai', 'type'], 3);
  const colDiff = findHeaderCol(['difficulty', 'diff', 'level'], 4);
  const colQuestion = findHeaderCol(['question', 'prompt', 'cauhoi'], 5);
  const colA = findHeaderCol(['optiona', 'a'], 6);
  const colB = findHeaderCol(['optionb', 'b'], 7);
  const colC = findHeaderCol(['optionc', 'c'], 8);
  const colD = findHeaderCol(['optiond', 'd'], 9);
  const colCorrect = findHeaderCol(['correctindex', 'correct', 'answer', 'dapan'], 10);
  const colExplain = findHeaderCol(['explanation', 'explain', 'giaithich'], 11);
  const colGroupId = findHeaderCol(['groupid', 'group', 'manhom'], 12);
  const colPassage = findHeaderCol(['passage', 'reading', 'doanvan'], 13);
  const colAudioUrl = findHeaderCol(['audiourl', 'audio', 'mp3', 'fileaudio'], 14);
  const colTranscript = findHeaderCol(['transcript', 'script', 'loithoai'], 15);

  const questions: QuestionItem[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    if (is12PlusCol) {
      if (cols.length < 11) {
        return {
          questions: [],
          error: `Dòng ${i + 1} thiếu cột (chuẩn 12–16 cột: id,className,testName,section,difficulty,question,optionA,optionB,optionC,optionD,correctIndex,explanation[,groupId,passage,audioUrl,transcript]).`,
        };
      }
      const getCell = (idx: number) => (idx >= 0 && idx < cols.length ? cols[idx].trim() : '');

      const rawId = getCell(colId);
      const className = getCell(colClass);
      const testName = getCell(colTest);
      const section = getCell(colSection);
      const rawDiff = getCell(colDiff);
      const question = getCell(colQuestion);
      const optionA = getCell(colA);
      const optionB = getCell(colB);
      const optionC = getCell(colC);
      const optionD = getCell(colD);
      const rawCorrect = getCell(colCorrect);
      const explanation = getCell(colExplain);
      const groupId = getCell(colGroupId) || undefined;
      const passage = decodeMultilineText(getCell(colPassage));
      const audioUrl = getCell(colAudioUrl) || undefined;
      const transcript = decodeMultilineText(getCell(colTranscript));

      const correctIndex = parseCorrectIndex(rawCorrect);
      if (correctIndex === -1) {
        return {
          questions: [],
          error: `Dòng ${i + 1} có correctIndex không hợp lệ ("${rawCorrect}" — dùng 0–3 hoặc A–D).`,
        };
      }
      if (!question) {
        return { questions: [], error: `Dòng ${i + 1} bị trống nội dung câu hỏi.` };
      }

      const opts = [optionA, optionB, optionC, optionD];
      questions.push({
        id: rawId || `csv_${Date.now()}_${i}`,
        className: className || 'Lớp Nhập Mới',
        testName: testName || 'Bài Kiểm Tra Mới',
        section: section || '1. Trắc nghiệm',
        difficulty: parseDifficulty(rawDiff),
        question,
        optionA,
        optionB,
        optionC,
        optionD,
        correctIndex,
        explanation: explanation || `Đáp án đúng là: ${opts[correctIndex]}.`,
        groupId,
        passage,
        audioUrl,
        transcript,
      });
    } else {
      // Legacy 9-col CSV fallback: regionId,difficulty,prompt,optionA,optionB,optionC,optionD,correctIndex,explanation
      if (cols.length < 8) {
        return { questions: [], error: `Dòng ${i + 1} trong CSV thiếu cột bắt buộc.` };
      }
      const [rawRegion, rawDiff, prompt, optionA, optionB, optionC, optionD, rawCorrect, explanation = ''] = cols;
      const correctIndex = parseCorrectIndex(rawCorrect);
      if (correctIndex === -1) {
        return { questions: [], error: `Dòng ${i + 1} có correctIndex không hợp lệ.` };
      }
      const opts = [optionA, optionB, optionC, optionD];
      questions.push({
        id: `legacy_csv_${Date.now()}_${i}`,
        className: 'Bộ Đề Nhập Cũ',
        testName: `Chủ đề ${rawRegion || 'Tổng hợp'}`,
        section: '1. Trắc nghiệm',
        difficulty: parseDifficulty(rawDiff),
        question: prompt,
        optionA,
        optionB,
        optionC,
        optionD,
        correctIndex,
        explanation: explanation || `Đáp án đúng là: ${opts[correctIndex]}.`,
      });
    }
  }

  return { questions: applyGroupInheritance(questions) };
}

export function normalizeRawQuestionObject(item: Record<string, unknown>, idx: number): QuestionItem | null {
  const questionText =
    typeof item.question === 'string'
      ? item.question.trim()
      : typeof item.prompt === 'string'
        ? item.prompt.trim()
        : '';

  if (!questionText) return null;

  let optionA = typeof item.optionA === 'string' ? item.optionA.trim() : '';
  let optionB = typeof item.optionB === 'string' ? item.optionB.trim() : '';
  let optionC = typeof item.optionC === 'string' ? item.optionC.trim() : '';
  let optionD = typeof item.optionD === 'string' ? item.optionD.trim() : '';

  if (Array.isArray(item.options) && item.options.length === 4) {
    optionA = String(item.options[0] ?? '').trim();
    optionB = String(item.options[1] ?? '').trim();
    optionC = String(item.options[2] ?? '').trim();
    optionD = String(item.options[3] ?? '').trim();
  }

  if (!optionA && !optionB && !optionC && !optionD) return null;

  const correctIndex = parseCorrectIndex(item.correctIndex);
  if (correctIndex === -1) return null;

  const rawSource =
    item.source === 'google_drive' || item.source === 'local' || item.source === 'default'
      ? item.source
      : undefined;

  const opts = [optionA, optionB, optionC, optionD];
  return {
    id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `q_${Date.now()}_${idx}`,
    className:
      typeof item.className === 'string' && item.className.trim()
        ? item.className.trim()
        : 'Lớp Nhập Mới',
    testName:
      typeof item.testName === 'string' && item.testName.trim()
        ? item.testName.trim()
        : 'Bài Kiểm Tra Mới',
    section:
      typeof item.section === 'string' && item.section.trim()
        ? item.section.trim()
        : 'Trắc nghiệm',
    difficulty: parseDifficulty(item.difficulty),
    question: questionText,
    optionA,
    optionB,
    optionC,
    optionD,
    correctIndex,
    explanation:
      typeof item.explanation === 'string' && item.explanation.trim()
        ? item.explanation.trim()
        : `Đáp án đúng là: ${opts[correctIndex]}.`,
    groupId:
      typeof item.groupId === 'string' && item.groupId.trim() ? item.groupId.trim() : undefined,
    passage:
      typeof item.passage === 'string' ? decodeMultilineText(item.passage) : undefined,
    audioUrl:
      typeof item.audioUrl === 'string' && item.audioUrl.trim() ? item.audioUrl.trim() : undefined,
    transcript:
      typeof item.transcript === 'string' ? decodeMultilineText(item.transcript) : undefined,
    imageUrl: typeof item.imageUrl === 'string' && item.imageUrl.trim() ? item.imageUrl.trim() : undefined,
    source: rawSource,
    sourceFileId:
      typeof item.sourceFileId === 'string' && item.sourceFileId.trim()
        ? item.sourceFileId.trim()
        : undefined,
  };
}

export function parseQuestionsFromJson(raw: string): { questions: QuestionItem[]; error?: string } {
  try {
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : parsed?.questions || parsed?.questionBank;
    if (!Array.isArray(list) || list.length === 0) {
      return { questions: [], error: 'File JSON phải chứa một mảng câu hỏi hợp lệ.' };
    }
    const normalized: QuestionItem[] = [];
    for (let i = 0; i < list.length; i++) {
      const q = normalizeRawQuestionObject(list[i] as Record<string, unknown>, i);
      if (!q) {
        return {
          questions: [],
          error: `Câu hỏi thứ #${i + 1} trong JSON bị thiếu trường bắt buộc (question, optionA–D, correctIndex).`,
        };
      }
      normalized.push(q);
    }
    return { questions: applyGroupInheritance(normalized) };
  } catch {
    return { questions: [], error: 'Không thể đọc file JSON. Vui lòng kiểm tra lại cú pháp.' };
  }
}

export function exportQuestionsToCsv(questions: QuestionItem[]): string {
  const header =
    'id,className,testName,section,difficulty,question,optionA,optionB,optionC,optionD,correctIndex,explanation,groupId,passage,audioUrl,transcript';
  const esc = (val: string | number | undefined) => {
    // Encode real newlines as literal \n so Excel / Google Sheets stays cleanly 1 row per question
    const s = String(val ?? '').replace(/\r?\n/g, '\\n');
    if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const rows = questions.map((q) =>
    [
      esc(q.id),
      esc(q.className),
      esc(q.testName),
      esc(q.section),
      q.difficulty,
      esc(q.question),
      esc(q.optionA),
      esc(q.optionB),
      esc(q.optionC),
      esc(q.optionD),
      q.correctIndex,
      esc(q.explanation),
      esc(q.groupId ?? ''),
      esc(q.passage ?? ''),
      esc(q.audioUrl ?? ''),
      esc(q.transcript ?? ''),
    ].join(',')
  );
  return '\uFEFF' + [header, ...rows].join('\n');
}

/**
 * Tạo file CSV mẫu chuẩn 16 cột gồm:
 * - 1 câu Trắc nghiệm thông thường
 * - 2 câu Đọc hiểu (Reading Cloze) dùng chung groupId "read_01" (chỉ cần điền passage ở câu 1)
 * - 2 câu Nghe hiểu (Listening) dùng chung groupId "listen_01" (chỉ cần điền audioUrl & transcript ở câu 1)
 */
export function generateSampleCsvTemplate(): string {
  const sampleRows: QuestionItem[] = [
    {
      id: 'sample_mcq_01',
      className: 'Lớp 9SE1',
      testName: 'Đề Mẫu 16 Cột (Reading & Listening)',
      section: 'Unit 7 • Trắc nghiệm',
      difficulty: 1,
      question: 'Ha Long Bay is one of the most famous natural ______ in Viet Nam.',
      optionA: 'wonders',
      optionB: 'schedules',
      optionC: 'passengers',
      optionD: 'souvenirs',
      correctIndex: 0,
      explanation: '"Natural wonders" nghĩa là kỳ quan thiên nhiên.',
    },
    {
      id: 'sample_read_01',
      className: 'Lớp 9SE1',
      testName: 'Đề Mẫu 16 Cột (Reading & Listening)',
      section: 'Reading • Cloze Test',
      difficulty: 2,
      question: 'Choose the best word to fill in blank (1) in the passage.',
      optionA: 'located',
      optionB: 'locating',
      optionC: 'location',
      optionD: 'locate',
      correctIndex: 0,
      explanation: 'Cấu trúc bị động "is located in..." (tọa lạc tại...).',
      groupId: 'read_01',
      passage:
        'Phong Nha - Ke Bang National Park is (1) ___ in Quang Binh Province, central Viet Nam. It is famous for its magnificent limestone mountains and huge cave systems.\nEvery year, thousands of tourists visit the park to (2) ___ underground rivers and learn about rare wildlife species.',
    },
    {
      id: 'sample_read_02',
      className: 'Lớp 9SE1',
      testName: 'Đề Mẫu 16 Cột (Reading & Listening)',
      section: 'Reading • Cloze Test',
      difficulty: 2,
      question: 'Choose the best word to fill in blank (2) in the passage.',
      optionA: 'explore',
      optionB: 'invent',
      optionC: 'produce',
      optionD: 'repair',
      correctIndex: 0,
      explanation: 'Động từ "explore" (khám phá) phù hợp với ngữ cảnh khám phá sông ngầm.',
      groupId: 'read_01',
      // Cố tình để trống passage ở câu 2 để minh họa cơ chế tự kế thừa theo groupId!
    },
    {
      id: 'sample_listen_01',
      className: 'Lớp 9SE1',
      testName: 'Đề Mẫu 16 Cột (Reading & Listening)',
      section: 'Listening • Hội thoại',
      difficulty: 2,
      question: 'Where is Lan planning to go with her family this weekend?',
      optionA: 'Ba Vi National Park',
      optionB: 'Da Nang Beach',
      optionC: 'Sa Pa Town',
      optionD: 'Phu Quoc Island',
      correctIndex: 0,
      explanation: 'Trong đoạn hội thoại, Lan nói: "We are going to Ba Vi National Park on Saturday morning."',
      groupId: 'listen_01',
      audioUrl: 'TTS',
      transcript:
        'Nam: Hi Lan! Do you have any plans for this weekend?\nLan: Yes! My family and I are going to Ba Vi National Park on Saturday morning.\nNam: That sounds wonderful! How will you get there?\nLan: My dad will drive our car, and we plan to have a picnic near the pine forest.',
    },
    {
      id: 'sample_listen_02',
      className: 'Lớp 9SE1',
      testName: 'Đề Mẫu 16 Cột (Reading & Listening)',
      section: 'Listening • Hội thoại',
      difficulty: 2,
      question: 'How will Lan’s family travel to the destination?',
      optionA: 'By train',
      optionB: 'By car',
      optionC: 'By coach',
      optionD: 'By motorbike',
      correctIndex: 1,
      explanation: 'Lan nói rõ: "My dad will drive our car".',
      groupId: 'listen_01',
      // Cố tình để trống audioUrl & transcript ở câu 2 để minh họa tự kế thừa theo groupId!
    },
  ];
  return exportQuestionsToCsv(sampleRows);
}

export function generateSampleJsonTemplate(): string {
  return JSON.stringify(DEFAULT_QUESTIONS.slice(0, 12), null, 2);
}

/**
 * Gộp câu hỏi mới vào ngân hàng đề hiện có (Append / Merge), tự động bỏ qua trùng ID
 */
export function mergeQuestionsSkipDuplicates(
  existing: QuestionItem[],
  incoming: QuestionItem[]
): { merged: QuestionItem[]; addedCount: number; skippedCount: number } {
  const existingIds = new Set(existing.map((q) => q.id));
  const toAdd: QuestionItem[] = [];
  let skippedCount = 0;

  for (const item of incoming) {
    if (existingIds.has(item.id)) {
      skippedCount++;
    } else {
      existingIds.add(item.id);
      toAdd.push(item);
    }
  }

  return {
    merged: [...existing, ...toAdd],
    addedCount: toAdd.length,
    skippedCount,
  };
}
