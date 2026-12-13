import type {
  CardioFinisher,
  DayType,
  MobilityStretch,
  WarmupDrill,
  WarmupPlan,
} from '../domain/types';

const UPPER_RAMP: WarmupPlan = {
  raise: {
    ar: 'مشي سريع على المشاية بميل خفيف أو عجلة 3–4 دقايق (تنفس دافي بدون نهجان، RPE 4 — تسخين مش إرهاق).',
    en: '3–4 min brisk walk or easy bike (light warmth, zero fatigue, RPE 4).',
  },
  raiseDurationSec: 240,
  raiseGif: './warmups/incline_walk/demo.gif',
  raiseThumb: './warmups/incline_walk/thumb.webp',
  drills: [
    {
      id: 'scapular_pushup',
      name: { ar: 'تفكيك وتنشيط لوحي الكتف', en: 'Scapular Push-Ups' },
      prescription: { ar: '10–12 عدة', en: '10–12 reps' },
      durationSec: 30,
      gif: './warmups/scapular_pushup/demo.gif',
      thumb: './warmups/scapular_pushup/thumb.webp',
      cue: {
        ar: 'خلّي كوعيك مفرودين تماماً، اسمح لصدرك ينزل فيضم لوحي الكتف، وبعدها ادفع الأرض لفوق لتنشيط عضلات لوح الكتف.',
        en: 'Keep elbows locked straight; let chest sink to pinch shoulder blades, then push floor away to activate scapular stabilizers.',
      },
    },
    {
      id: 'shoulder_external_rotation',
      name: { ar: 'تفعيل الكفة المدورة للكتف', en: 'Shoulder External Rotation' },
      prescription: { ar: '10 عدات / ذراع', en: '10 reps / arm' },
      durationSec: 45,
      gif: './warmups/shoulder_external_rotation/demo.gif',
      thumb: './warmups/shoulder_external_rotation/thumb.webp',
      cue: {
        ar: 'ثبّت كوعك بزاوية 90° لازق في جنبك، وافتح الساعد للخارج بوزن خفيف جداً لتدفئة وحماية مفصل الكتف قبل الدفع.',
        en: 'Pin bent 90° elbow at your side and rotate forearm outward smoothly with light load to armor the shoulder capsule.',
      },
    },
    {
      id: 'inchworm_walkout',
      name: { ar: 'المشي باليدين لفتح الصدر والكور', en: 'Inchworm Walkouts' },
      prescription: { ar: '6 عدات بطيئة', en: '6 slow reps' },
      durationSec: 45,
      gif: './warmups/inchworm_walkout/demo.gif',
      thumb: './warmups/inchworm_walkout/thumb.webp',
      cue: {
        ar: 'امشِ بإيديك لقدام لوضع البلانك واثبت ثانية بشد البطن والكتف، وبعدها ارجع ببطء لمرونة العمود الفقري والخلفية.',
        en: 'Walk hands out into a strong plank, brace abs and shoulders for 1s, then walk back cleanly.',
      },
    },
    {
      id: 'wrist_circles',
      name: { ar: 'تليين وتدوير مفصل الريست', en: 'Wrist Mobility Circles' },
      prescription: { ar: '30 ثانية لكل اتجاه', en: '30s each direction' },
      durationSec: 30,
      gif: './warmups/wrist_circles/demo.gif',
      thumb: './warmups/wrist_circles/thumb.webp',
      cue: {
        ar: 'دوّر مفصل الريست بمدى كامل في الاتجاهين لتهيئة الساعدين والأوتار للقبض والدفع بأمان.',
        en: 'Rotate wrists through full smooth circles both ways to lubricate tendons before gripping heavy.',
      },
    },
  ],
  potentiateNote: {
    ar: 'العب مجموعتين تسخين تدريجي على أول تمرين وارتاح 60–90ث قبل أول مجموعة جد:',
    en: 'Perform 2 progressive ramp-up sets on Lift #1, rest 60–90s before working sets:',
  },
};

const LOWER_RAMP: WarmupPlan = {
  raise: {
    ar: 'مشي سريع على المشاية أو عجلة 3–4 دقايق لتدفئة الركبة والحوض ورفع درجة حرارة العضلات.',
    en: '3–4 min brisk incline walk or bike to warm knees, hips, and core temp.',
  },
  raiseDurationSec: 240,
  raiseGif: './warmups/incline_walk/demo.gif',
  raiseThumb: './warmups/incline_walk/thumb.webp',
  drills: [
    {
      id: 'worlds_greatest_warmup',
      name: { ar: 'فتح الحوض والعمود الفقري الشامل', en: 'World’s Greatest Stretch' },
      prescription: { ar: '5 عدات / جنب', en: '5 slow reps / side' },
      durationSec: 45,
      gif: './warmups/worlds_greatest_warmup/demo.gif',
      thumb: './warmups/worlds_greatest_warmup/thumb.webp',
      cue: {
        ar: 'اطعن لقدام وانزل بكوعك جوه الرجل ثم لف صدرك للسما لفتح الحوض والظهر العلوي دفعة واحدة.',
        en: 'Lunge forward, drop elbow inside front foot, then rotate chest skyward to open hips & thoracic spine.',
      },
    },
    {
      id: 'ankle_circles',
      name: { ar: 'تليين مفصل الكاحل للسكوات', en: 'Ankle Mobility Circles' },
      prescription: { ar: '10 دوائر / رجل', en: '10 circles / foot' },
      durationSec: 30,
      gif: './warmups/ankle_circles/demo.gif',
      thumb: './warmups/ankle_circles/thumb.webp',
      cue: {
        ar: 'دوّر الكاحل بمدى واسع في الاتجاهين لفتح مرونة المفصل وتحسين عمق السكوات والـ Leg Press.',
        en: 'Trace wide controlled circles with each ankle to unlock dorsiflexion and smoother squat depth.',
      },
    },
    {
      id: 'glute_bridge_activation',
      name: { ar: 'تنشيط الأرداف وحماية أسفل الظهر', en: 'Glute Bridge Activation' },
      prescription: { ar: '12 عدة بعصر', en: '12 reps w/ pause' },
      durationSec: 40,
      gif: './warmups/glute_bridge_activation/demo.gif',
      thumb: './warmups/glute_bridge_activation/thumb.webp',
      cue: {
        ar: 'ادفع بكعوبك لفوق واعصر الأرداف ثانيتين في الأعلى مع شد البطن من غير تقويس أسفل الظهر.',
        en: 'Drive through heels, squeeze glutes 2s at top with braced abs without hyperextending lower back.',
      },
    },
    {
      id: 'dynamic_lunge_warmup',
      name: { ar: 'طعن ديناميكي لفتح الفخذ والحوض', en: 'Dynamic Bodyweight Lunges' },
      prescription: { ar: '8 عدات / رجل', en: '8 reps / leg' },
      durationSec: 45,
      gif: './warmups/dynamic_lunge_warmup/demo.gif',
      thumb: './warmups/dynamic_lunge_warmup/thumb.webp',
      cue: {
        ar: 'خطوة سلسة لقدام وثبات ثانية لفتح عضلات الفخذ الأمامية ومثنّيات الحوض قبل الأوزان.',
        en: 'Step smoothly into controlled alternating lunges to prime quads, knees, and hip flexors.',
      },
    },
  ],
  potentiateNote: {
    ar: 'العب مجموعتين تسخين تدريجي على أول تمرين وارتاح 60–90ث قبل أول مجموعة جد:',
    en: 'Perform 2 progressive ramp-up sets on Lift #1, rest 60–90s before working sets:',
  },
};

export const DAY_RAMP_WARMUP: Record<DayType, WarmupPlan> = {
  upper_a: UPPER_RAMP,
  upper_b: UPPER_RAMP,
  lower_a: LOWER_RAMP,
  lower_b: LOWER_RAMP,
};

const UPPER_CARDIO: CardioFinisher = {
  title: {
    ar: 'كارديو Zone 2 لصحة القلب واللياقة',
    en: 'Zone 2 Heart-Health Incline Walk',
  },
  durationMin: 12,
  intensityTag: {
    ar: '12–15 دقيقة · Zone 2',
    en: '12–15 min · Zone 2',
  },
  gif: './warmups/incline_walk/demo.gif',
  thumb: './warmups/incline_walk/thumb.webp',
  cue: {
    ar: 'مشي على المشاية (سرعة 5–5.5 · ميل 8–10%) بنبض متوسط تقدر تتكلم فيه جملة قصيرة؛ بيرفع كفاءة القلب وحرق الدهون من غير ما يأثر على البناء العضلي.',
    en: 'Incline treadmill walk (5–5.5 km/h at 8–10% incline) at conversational pace to boost aerobic capacity & heart health without interfering with strength.',
  },
};

const LOWER_CARDIO: CardioFinisher = {
  title: {
    ar: 'تهدئة ومشي استشفاء بعد الرجل',
    en: 'Easy Post-Leg Cool-Down Walk',
  },
  durationMin: 6,
  intensityTag: {
    ar: '5–8 دقايق · خفيف',
    en: '5–8 min · Easy',
  },
  gif: './warmups/incline_walk/demo.gif',
  thumb: './warmups/incline_walk/thumb.webp',
  cue: {
    ar: 'مشي هادي على المشاية بدون ميل لتهدئة النبض وتصريف الإجهاد من الرجلين وتحسين الاستشفاء.',
    en: 'Gentle flat walk to bring heart rate down, flush legs, and speed up recovery.',
  },
};

export const DAY_CARDIO_FINISHER: Record<DayType, CardioFinisher> = {
  upper_a: UPPER_CARDIO,
  upper_b: UPPER_CARDIO,
  lower_a: LOWER_CARDIO,
  lower_b: LOWER_CARDIO,
};

const UPPER_STRETCHES: MobilityStretch[] = [
  {
    id: 'chest_stretch',
    name: { ar: 'إطالة الصدر والكتف الأمامي', en: 'Chest & Front Delt Opener' },
    durationSec: 30,
    gif: './stretches/chest_stretch/demo.gif',
    thumb: './stretches/chest_stretch/thumb.webp',
    cue: {
      ar: 'افتح صدرك للخارج وارجع بالكوع لورا بهدوء مع تنفس عميق 30 ثانية.',
      en: 'Open chest gently with elbows drawn back and breathe deeply for 30s.',
    },
  },
  {
    id: 'lat_stretch',
    name: { ar: 'إطالة المجنص والظهر العلوي', en: 'Kneeling Lat & Spine Stretch' },
    durationSec: 30,
    gif: './stretches/lat_stretch/demo.gif',
    thumb: './stretches/lat_stretch/thumb.webp',
    cue: {
      ar: 'اسند إيديك على بنش وانزل بصدرك لتحت مع زفير طويل لتمديد المجنص.',
      en: 'Rest hands on a bench and sink chest toward floor with slow exhales.',
    },
  },
  {
    id: 'triceps_stretch',
    name: { ar: 'إطالة الترايسبس والكتف', en: 'Overhead Triceps Stretch' },
    durationSec: 30,
    gif: './stretches/triceps_stretch/demo.gif',
    thumb: './stretches/triceps_stretch/thumb.webp',
    cue: {
      ar: 'اسحب الكوع فوق راسك بلطف 30 ثانية لكل ذراع من غير تقويس الظهر.',
      en: 'Gently guide elbow overhead 30s per arm while keeping ribs tucked.',
    },
  },
  {
    id: 'rear_delt_stretch',
    name: { ar: 'إطالة الكتف الخلفي وأعلى الظهر', en: 'Cross-Body Rear Delt Stretch' },
    durationSec: 30,
    gif: './stretches/rear_delt_stretch/demo.gif',
    thumb: './stretches/rear_delt_stretch/thumb.webp',
    cue: {
      ar: 'عدي ذراعك قدام صدرك واضغط برفق 30 ثانية لكل كتف مع تنزيل الكتف لتحت.',
      en: 'Draw arm gently across chest 30s per side with shoulder depressed.',
    },
  },
];

const LOWER_STRETCHES: MobilityStretch[] = [
  {
    id: 'worlds_greatest_stretch',
    name: { ar: 'إطالة الحوض والعمود الفقري الشاملة', en: 'World’s Greatest Stretch' },
    durationSec: 35,
    gif: './stretches/worlds_greatest_stretch/demo.gif',
    thumb: './stretches/worlds_greatest_stretch/thumb.webp',
    cue: {
      ar: 'اطعن لقدام وافتح صدرك لفوق ناحية الركبة الأمامية لمرونة الحوض والظهر.',
      en: 'Lunge forward and rotate chest toward front knee for hip & spine mobility.',
    },
  },
  {
    id: 'hamstring_stretch',
    name: { ar: 'إطالة العضلة الخلفية للفخذ', en: 'Standing Hamstring Stretch' },
    durationSec: 30,
    gif: './stretches/hamstring_stretch/demo.gif',
    thumb: './stretches/hamstring_stretch/thumb.webp',
    cue: {
      ar: 'ارفع كعب رجل على بنش أو ستيب وميل بحوضك بظهر مفرود 30 ثانية لكل رجل.',
      en: 'Rest heel on a bench and hinge hips forward with a flat back, 30s per side.',
    },
  },
  {
    id: 'glute_stretch',
    name: { ar: 'إطالة الأرداف والحوض', en: 'Seated Figure-4 Glute Stretch' },
    durationSec: 30,
    gif: './stretches/glute_stretch/demo.gif',
    thumb: './stretches/glute_stretch/thumb.webp',
    cue: {
      ar: 'حط كاحل على الركبة التانية وميل لقدام بظهر مفرود لتفكيك شد الأرداف.',
      en: 'Cross ankle over opposite knee and lean gently with tall spine, 30s/side.',
    },
  },
  {
    id: 'calf_stretch',
    name: { ar: 'إطالة السمانة والكاحل', en: 'Wall / Step Calf Stretch' },
    durationSec: 30,
    gif: './stretches/calf_stretch/demo.gif',
    thumb: './stretches/calf_stretch/thumb.webp',
    cue: {
      ar: 'ثبت الكعب في الأرض واضغط بالركبة لقدام لتحسين مرونة الكاحل والسكوات.',
      en: 'Keep heel planted and drive knee slightly forward to unlock ankle mobility.',
    },
  },
];

export const DAY_STRETCHES: Record<DayType, MobilityStretch[]> = {
  upper_a: UPPER_STRETCHES,
  upper_b: UPPER_STRETCHES,
  lower_a: LOWER_STRETCHES,
  lower_b: LOWER_STRETCHES,
};

export const DESK_POSTURE_RESET: WarmupDrill[] = [
  {
    id: 'desk_chest_opener',
    name: { ar: 'فتح الصدر وتفكيك الكتف المدوّر', en: 'Chest & Front Delt Opener' },
    prescription: { ar: '45 ثانية', en: '45 sec hold' },
    durationSec: 45,
    gif: './stretches/chest_stretch/demo.gif',
    thumb: './stretches/chest_stretch/thumb.webp',
    cue: {
      ar: 'افرد صدرك واسحب لوحي الكتف للخلف وتحت مع تنفس عميق لتفكيك انحناء قعدة المكتب.',
      en: 'Open chest wide and draw shoulder blades back and down while breathing deeply.',
    },
  },
  {
    id: 'desk_thoracic_lat',
    name: { ar: 'فرد العمود الفقري العلوي والمجنص', en: 'Thoracic & Lat Extension' },
    prescription: { ar: '45 ثانية', en: '45 sec hold' },
    durationSec: 45,
    gif: './stretches/lat_stretch/demo.gif',
    thumb: './stretches/lat_stretch/thumb.webp',
    cue: {
      ar: 'اسند إيديك على بنش أو كرسي وانزل بصدرك لتحت مع زفير طويل لفرد تقوّس أعلى الظهر.',
      en: 'Rest hands on a bench or desk and sink chest downward on slow exhales to extend upper back.',
    },
  },
  {
    id: 'desk_scapular_reset',
    name: { ar: 'تنشيط لوح الكتف وفرد الرقبة', en: 'Scapular Control & Neck Reset' },
    prescription: { ar: '45 ثانية (12 عدة)', en: '45 sec (12 slow reps)' },
    durationSec: 45,
    gif: './warmups/scapular_pushup/demo.gif',
    thumb: './warmups/scapular_pushup/thumb.webp',
    cue: {
      ar: 'كوعيك مفرودين واسحب الكتفين بعيد عن ودانك مع شد الدقن للخلف برفق بدون رفع الرأس.',
      en: 'Keep elbows straight, pull shoulders away from ears, and gently tuck chin back.',
    },
  },
  {
    id: 'desk_pelvic_core',
    name: { ar: 'تثبيت الحوض والكور العميق', en: 'Deep Core & Pelvic Alignment' },
    prescription: { ar: '60 ثانية', en: '60 sec controlled' },
    durationSec: 60,
    gif: './exercises/dead_bug/demo.gif',
    thumb: './exercises/dead_bug/thumb.webp',
    cue: {
      ar: 'الزق أسفل ضهرك في الأرض وبدّل الرجلين ببطء مع زفير كامل لحماية القطنية.',
      en: 'Press lower back gently into the floor and alternate limbs slowly with full exhales.',
    },
  },
];
