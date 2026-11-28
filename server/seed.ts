import { hashPassword } from './auth.js';
import { getDb } from './db.js';
import type { EvaluationCriterion, SystemSettings } from './types.js';

export const DEFAULT_EVALUATION_CRITERIA: EvaluationCriterion[] = [
  {
    key: 'katatasan',
    label: 'Katatasan at Bigkas',
    description: 'Lakas ng loob, wastong pagbigkas ng mga salitang Filipino, at natural na daloy ng pananalita.',
    maxScore: 25,
  },
  {
    key: 'nilalaman',
    label: 'Nilalaman at Kaugnayan',
    description: 'Lalim ng ideya, malinaw na mensahe, at direktang kaugnayan sa ibinigay na tanong.',
    maxScore: 30,
  },
  {
    key: 'balarila',
    label: 'Wastong Balarila at Bokabularyo',
    description: 'Tamang pagbubuo ng pangungusap at mayamang paggamit ng wikang Filipino.',
    maxScore: 25,
  },
  {
    key: 'kumpiyansa',
    label: 'Kumpiyansa at Linaw ng Boses',
    description: 'Kalinawan ng tinig, tamang bilis, at mahusay na pagpapahayag ng damdamin.',
    maxScore: 20,
  },
];

const INITIAL_CATEGORIES = [
  {
    name: 'Edukasyon at Aralin',
    slug: 'edukasyon',
    description: 'Mga tanong tungkol sa pag-aaral, silid-aralan, kurso, at pag-unlad sa paaralan.',
  },
  {
    name: 'Buhay-Paaralan',
    slug: 'buhay-paaralan',
    description: 'Mga karanasan kasama ang mga guro, kamag-aral, at pang-araw-araw na buhay sa kampus.',
  },
  {
    name: 'Kasanayan sa Pag-aaral',
    slug: 'kasanayan-sa-pag-aaral',
    description: 'Mga pamamaraan sa pananaliksik, pagbabasa, pag-uulat, at pamamahala ng oras sa klase.',
  },
  {
    name: 'Teknolohiya sa Paaralan',
    slug: 'teknolohiya-sa-paaralan',
    description: 'Tamang paggamit ng makabagong kagamitan at digital na plataporma sa pag-aaral.',
  },
  {
    name: 'Pamumuno at Aktibidad',
    slug: 'pamumuno-at-aktibidad',
    description: 'Pakikilahok sa pangkatang gawain, student council, at mga proyektong pampaaralan.',
  },
  {
    name: 'Pagpapahalaga sa Paaralan',
    slug: 'pagpapahalaga-sa-paaralan',
    description: 'Mabuting asal, disiplina, respeto, at kumpiyansa sa pakikipagtalastasan sa klase.',
  },
  {
    name: 'Kalikasan sa Paaralan',
    slug: 'kalikasan-sa-paaralan',
    description: 'Pangangalaga sa kalinisan at luntiang kapaligiran ng buong kampus.',
  },
  {
    name: 'Kultura at Wika',
    slug: 'kultura-at-wika',
    description: 'Pagpapayabong ng wikang Filipino at kulturang Pilipino sa loob ng paaralan.',
  },
];

const LEGACY_NON_SCHOOL_TITLES = [
  'Pinakamahalagang Aral sa Buhay',
  'Pangangalaga sa Kalikasan',
  'Pagmamahal sa Pamilya',
  'Pangulo ng Pilipinas sa Isang Araw',
  'Kahulugan ng Tunay na Tagumpay',
  'Kalinisan at Kaayusan sa Komunidad',
  'Kaugaliang Pilipino na Ipinagmamalaki',
  'Isang Araw na Walang Internet',
  'Pagharap sa Pagsubok',
  'Pagbabago sa Paaralan',
  'Teknolohiya sa Edukasyon',
  'Paghikayat sa Pagbabasa ng Aklat',
];

const INITIAL_QUESTIONS = [
  // Junior High School (Baitang 7-10)
  {
    title: 'Pagpapabuti sa Inyong Paaralan',
    content:
      'Kung bibigyan ka ng pagkakataong pagandahin ang isang bahagi o pasilidad ng inyong paaralan, ano ito at paano ito makatutulong sa mga kamag-aral?',
    categorySlug: 'buhay-paaralan',
    difficulty: 'Easy',
    targetGradeLevel: 'JHS',
    prepSeconds: 15,
  },
  {
    title: 'Paboritong Asignatura sa Klase',
    content:
      'Aling asignatura sa paaralan ang pinakakinagigiliwan mo ngayong taon at paano nito nahuhubog ang iyong kaalaman?',
    categorySlug: 'edukasyon',
    difficulty: 'Easy',
    targetGradeLevel: 'JHS',
    prepSeconds: 15,
  },
  {
    title: 'Pagtutulungan sa Silid-Aralan',
    content:
      'Paano mo maipakikita ang paggalang sa mga guro at pakikiisa sa pangkatang gawain sa loob ng silid-aralan?',
    categorySlug: 'pagpapahalaga-sa-paaralan',
    difficulty: 'Intermediate',
    targetGradeLevel: 'JHS',
    prepSeconds: 15,
  },
  {
    title: 'Tamang Oras para sa Takdang-Aralin',
    content:
      'Bilang mag-aaral sa hayskul, ano ang iyong mabisang paraan upang matapos ang mga takdang-aralin nang hindi napapabayaan ang pahinga?',
    categorySlug: 'kasanayan-sa-pag-aaral',
    difficulty: 'Intermediate',
    targetGradeLevel: 'JHS',
    prepSeconds: 15,
  },

  // Senior High School (Baitang 11-12)
  {
    title: 'Napiling Strand sa Senior High School',
    content:
      'Bakit mo pinili ang iyong kasalukuyang strand sa Senior High School at paano ka nito inihahanda sa kolehiyo o hanapbuhay?',
    categorySlug: 'edukasyon',
    difficulty: 'Intermediate',
    targetGradeLevel: 'SHS',
    prepSeconds: 15,
  },
  {
    title: 'Kahalagahan ng Tamang Pananaliksik',
    content:
      'Gaano kahalaga ang masusing pananaliksik at pagsusuri ng mapagkakatiwalaang sanggunian sa pagbuo ng mga ulat sa klase?',
    categorySlug: 'kasanayan-sa-pag-aaral',
    difficulty: 'Intermediate',
    targetGradeLevel: 'SHS',
    prepSeconds: 15,
  },
  {
    title: 'Responsableng Paggamit ng Teknolohiya sa Klase',
    content:
      'Ano ang tamang hangganan sa paggamit ng artipisyal na katalinuhan at internet sa paggawa ng mga proyektong pampaaralan?',
    categorySlug: 'teknolohiya-sa-paaralan',
    difficulty: 'Advanced',
    targetGradeLevel: 'SHS',
    prepSeconds: 20,
  },
  {
    title: 'Pamumuno sa Organisasyong Pampaaralan',
    content:
      'Kung ikaw ay mahahalal bilang pinuno ng samahang pangmag-aaral sa inyong paaralan, anong proyekto para sa estudyante ang unang isusulong mo?',
    categorySlug: 'pamumuno-at-aktibidad',
    difficulty: 'Intermediate',
    targetGradeLevel: 'SHS',
    prepSeconds: 15,
  },

  // Kolehiyo / Antas Tersyarya (hal. 1st-4th Year, BSIS, BSIT, BSEd)
  {
    title: 'Ambag ng Napiling Kurso sa Lipunan',
    content:
      'Paano makatutulong ang iyong napiling kurso o programa sa kolehiyo upang makapagbigay ng makabuluhang solusyon sa paaralan at komunidad?',
    categorySlug: 'edukasyon',
    difficulty: 'Intermediate',
    targetGradeLevel: 'Kolehiyo',
    prepSeconds: 15,
  },
  {
    title: 'Wikang Filipino sa Akademikong Presentasyon',
    content:
      'Bakit mahalaga ang malinaw na pagbigkas ng wikang Filipino sa pagtatanghal ng pananaliksik, tesis, o proyekto sa klase?',
    categorySlug: 'kultura-at-wika',
    difficulty: 'Intermediate',
    targetGradeLevel: 'Kolehiyo',
    prepSeconds: 15,
  },
  {
    title: 'Integridad sa Digital na Pag-aaral',
    content:
      'Bilang mag-aaral sa antas ng kolehiyo, paano natin mapananatili ang akademikong integridad sa gitna ng makabagong teknolohiya sa kampus?',
    categorySlug: 'teknolohiya-sa-paaralan',
    difficulty: 'Advanced',
    targetGradeLevel: 'Kolehiyo',
    prepSeconds: 20,
  },
  {
    title: 'Paghahanda sa Internship at Propesyon',
    content:
      'Anong mga kasanayan at disiplina na natutunan mo sa loob ng paaralan ang pinakamahalagang baon mo patungo sa internship at karera?',
    categorySlug: 'pamumuno-at-aktibidad',
    difficulty: 'Advanced',
    targetGradeLevel: 'Kolehiyo',
    prepSeconds: 20,
  },

  // Pangkalahatang Tanong Pampaaralan
  {
    title: 'Diwa ng Bayanihan sa Loob ng Kampus',
    content:
      'Paano maipakikita ang pagkakaisa at pagtutulungan ng mga mag-aaral sa tuwing may pangkatang proyekto o gawain sa paaralan?',
    categorySlug: 'buhay-paaralan',
    difficulty: 'Easy',
    targetGradeLevel: 'Pangkalahatan',
    prepSeconds: 15,
  },
  {
    title: 'Paghubog ng Kumpiyansa sa Pag-uulat',
    content:
      'Anong payo ang maibibigay mo sa isang kamag-aral na kinakabahan tuwing nagbibigay ng ulat sa harap ng klase?',
    categorySlug: 'pagpapahalaga-sa-paaralan',
    difficulty: 'Easy',
    targetGradeLevel: 'Pangkalahatan',
    prepSeconds: 15,
  },
  {
    title: 'Luntiang Kapaligiran sa Paaralan',
    content:
      'Anong simpleng hakbang ang maaaring simulan ng bawat estudyante upang manatiling malinis at maayos ang buong paaralan?',
    categorySlug: 'kalikasan-sa-paaralan',
    difficulty: 'Easy',
    targetGradeLevel: 'Pangkalahatan',
    prepSeconds: 15,
  },
  {
    title: 'Pagpapayabong ng Wikang Filipino sa Paaralan',
    content:
      'Bakit mahalagang ipagpatuloy ang masiglang paggamit ng wikang Filipino sa mga talakayan at programang pampaaralan?',
    categorySlug: 'kultura-at-wika',
    difficulty: 'Intermediate',
    targetGradeLevel: 'Pangkalahatan',
    prepSeconds: 15,
  },
];

let initPromise: Promise<void> | null = null;
let initializedKey: string | null = null;

export function resetSeedCache(): void {
  initPromise = null;
  initializedKey = null;
}

export async function initDatabase(): Promise<void> {
  const key =
    process.env.DATABASE_URL_POOLED ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_PATH ||
    'default';

  if (initializedKey === key && initPromise) {
    return initPromise;
  }

  initializedKey = key;
  initPromise = (async () => {
    const db = await getDb();

    // 1. Seed configured Admin account
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@bidangdila.ph').trim().toLowerCase();
    const adminUsername = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'BidangDilaAdmin#2026';
    const adminFullName = (process.env.ADMIN_FULL_NAME || 'Tagapangasiwa ng Bidang-Dila').trim();

    let adminRow = await db.get<{ id: number; email: string }>(
      "SELECT id, email FROM users WHERE role = 'admin' LIMIT 1"
    );

    if (!adminRow) {
      const existingCollision = await db.get<{ id: number }>(
        'SELECT id FROM users WHERE LOWER(email) = ? OR LOWER(username) = ?',
        adminEmail,
        adminUsername
      );

      if (!existingCollision) {
        const inserted = await db.get<{ id: number }>(
          `INSERT INTO users (email, username, password_hash, role, full_name, status)
           VALUES (?, ?, ?, 'admin', ?, 'active')
           RETURNING id`,
          adminEmail,
          adminUsername,
          hashPassword(adminPassword),
          adminFullName
        );
        if (inserted) {
          adminRow = { id: Number(inserted.id), email: adminEmail };
        }
      }
    } else if (
      adminRow.email.trim().toLowerCase() === 'admin@bidangdila.edu.ph' &&
      adminEmail !== 'admin@bidangdila.edu.ph'
    ) {
      const emailCollision = await db.get<{ id: number }>(
        'SELECT id FROM users WHERE LOWER(email) = ? AND id != ?',
        adminEmail,
        Number(adminRow.id)
      );
      if (!emailCollision) {
        await db.run(
          "UPDATE users SET email = ?, password_hash = ?, status = 'active' WHERE id = ?",
          adminEmail,
          hashPassword(adminPassword),
          Number(adminRow.id)
        );
      }
    }

    // 2. Seed Filipino question categories
    for (const cat of INITIAL_CATEGORIES) {
      await db.run(
        `INSERT INTO question_categories (name, slug, description)
         VALUES (?, ?, ?)
         ON CONFLICT (slug) DO NOTHING`,
        cat.name,
        cat.slug,
        cat.description
      );
    }

    // 3. Replace untouched legacy generic prompts with school-related grade-tailored Tagalog questions
    for (const legacyTitle of LEGACY_NON_SCHOOL_TITLES) {
      await db.run(
        `DELETE FROM questions
         WHERE title = ?
           AND NOT EXISTS (SELECT 1 FROM voice_responses vr WHERE vr.question_id = questions.id)`,
        legacyTitle
      );
    }

    for (const q of INITIAL_QUESTIONS) {
      const cat = await db.get<{ id: number }>(
        'SELECT id FROM question_categories WHERE slug = ?',
        q.categorySlug
      );
      if (cat) {
        await db.run(
          `INSERT INTO questions (title, content, category_id, difficulty, target_grade_level, status, is_published, prep_seconds, created_by)
           SELECT ?, ?, ?, ?, ?, 'active', 1, ?, ?
           WHERE NOT EXISTS (SELECT 1 FROM questions WHERE title = ?)`,
          q.title,
          q.content,
          Number(cat.id),
          q.difficulty,
          q.targetGradeLevel,
          q.prepSeconds,
          adminRow?.id ?? null,
          q.title
        );
      }

      const matchingRows = await db.all<{ id: number; target_grade_level: string; resp_cnt: number | string }>(
        `SELECT q.id, q.target_grade_level,
                (SELECT COUNT(*) FROM voice_responses vr WHERE vr.question_id = q.id) AS resp_cnt
         FROM questions q
         WHERE q.title = ?
         ORDER BY q.id ASC`,
        q.title
      );

      if (matchingRows.length > 0) {
        const keepRow = matchingRows.find((r) => Number(r.resp_cnt) > 0) ?? matchingRows[0];
        if (!keepRow.target_grade_level) {
          await db.run(
            'UPDATE questions SET target_grade_level = ? WHERE id = ?',
            q.targetGradeLevel,
            Number(keepRow.id)
          );
        }
        // Clean up untouched duplicate rows created by concurrent serverless cold starts
        for (const row of matchingRows) {
          if (Number(row.id) !== Number(keepRow.id) && Number(row.resp_cnt) === 0) {
            await db.run('DELETE FROM questions WHERE id = ?', Number(row.id));
          }
        }
      }
    }

    // 4. Seed default system settings
    const defaultSettings: Record<keyof SystemSettings, unknown> = {
      question_assignment_mode: 'random',
      default_prep_seconds: 15,
      allow_transcript_edit_before_submit: true,
      evaluation_criteria: DEFAULT_EVALUATION_CRITERIA,
    };

    for (const [settingKey, value] of Object.entries(defaultSettings)) {
      await db.run(
        `INSERT INTO system_settings (key, value_json)
         VALUES (?, ?)
         ON CONFLICT (key) DO NOTHING`,
        settingKey,
        JSON.stringify(value)
      );
    }
  })().catch((err) => {
    initPromise = null;
    initializedKey = null;
    throw err;
  });

  return initPromise;
}

export async function getSystemSettings(): Promise<SystemSettings> {
  const db = await getDb();
  const rows = await db.all<{ key: string; value_json: string }>(
    'SELECT key, value_json FROM system_settings'
  );
  const map = new Map<string, unknown>();
  for (const r of rows) {
    try {
      map.set(r.key, JSON.parse(r.value_json));
    } catch {
      // ignore invalid json
    }
  }

  return {
    question_assignment_mode:
      map.get('question_assignment_mode') === 'manual' ? 'manual' : 'random',
    default_prep_seconds:
      typeof map.get('default_prep_seconds') === 'number'
        ? Number(map.get('default_prep_seconds'))
        : 15,
    allow_transcript_edit_before_submit:
      typeof map.get('allow_transcript_edit_before_submit') === 'boolean'
        ? Boolean(map.get('allow_transcript_edit_before_submit'))
        : true,
    evaluation_criteria: Array.isArray(map.get('evaluation_criteria'))
      ? (map.get('evaluation_criteria') as EvaluationCriterion[])
      : DEFAULT_EVALUATION_CRITERIA,
  };
}
