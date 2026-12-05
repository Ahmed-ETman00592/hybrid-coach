import type { Exercise } from '../domain/types';

export const EXERCISES: Exercise[] = [
  // ==================== PUSH ====================
  {
    id: 'chest_press_machine',
    name: {
      ar: 'دفع صدر على الجهاز',
      en: 'Chest Press Machine',
    },
    dayGroup: 'push',
    pattern: 'horizontal_push',
    equipment: ['machines'],
    trackingType: 'weight_reps',
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 120,
    primaryMuscles: {
      ar: 'الصدر والكتف الأمامي والترايسبس',
      en: 'Chest, Anterior Delts, Triceps',
    },
    cues: {
      ar: [
        'اضبط الكرسي بحيث المقابض تكون في مستوى منتصف الصدر',
        'ثبت لوحي الكتف للخلف وللأسفل طوال الحركة',
        'انزل ببطء ثانيتين وادفع للأمام بدون فرد الكوع للآخر بعنف',
      ],
      en: [
        'Set seat height so handles align with mid-chest',
        'Keep shoulder blades retracted and depressed on the pad',
        'Lower for 2 seconds and press smoothly without snapping elbows',
      ],
    },
    mistakes: {
      ar: [
        'رفع الكتفين لفوق ناحية الودان',
        'ترك لوح الكتف يتفك لقدام في نهاية الدفع',
      ],
      en: [
        'Shrugging shoulders up toward the ears',
        'Letting shoulder blades round forward at lockout',
      ],
    },
    jointStress: ['shoulder', 'elbow'],
    videoSearchQuery: 'chest press machine proper form tutorial',
  },
  {
    id: 'dumbbell_bench_press',
    name: {
      ar: 'بنش برس بالدمبلز',
      en: 'Dumbbell Bench Press',
    },
    dayGroup: 'push',
    pattern: 'horizontal_push',
    equipment: ['dumbbells', 'bench'],
    trackingType: 'weight_reps',
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 120,
    primaryMuscles: {
      ar: 'الصدر والكتف الأمامي والترايسبس',
      en: 'Chest, Anterior Delts, Triceps',
    },
    cues: {
      ar: [
        'افتح الكوع بزاوية 45 درجة عن جسمك مش 90 درجة',
        'ثبت رجليك بقوة على الأرض طوال المجموعة',
        'انزل لحد مستوى الصدر بتحكم ثم ادفع لفوق',
      ],
      en: [
        'Keep elbows tucked at roughly 45 degrees from torso',
        'Plant both feet firmly into the floor throughout',
        'Lower under control to chest level before pressing',
      ],
    },
    mistakes: {
      ar: [
        'فتح الكوع بزاوية 90 درجة والضغط على مفصل الكتف',
        'خبط الدمبلز في بعض بعنف فوق',
      ],
      en: [
        'Flaring elbows out to 90 degrees',
        'Banging dumbbells together at the top',
      ],
    },
    jointStress: ['shoulder', 'elbow', 'wrist'],
    videoSearchQuery: 'dumbbell bench press proper form',
  },
  {
    id: 'incline_pushup',
    name: {
      ar: 'ضغط مائل على بنش',
      en: 'Incline Push-Up',
    },
    dayGroup: 'push',
    pattern: 'horizontal_push',
    equipment: ['bodyweight'],
    trackingType: 'bodyweight_reps',
    ladderId: 'pushup',
    ladderLevel: 0,
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 90,
    primaryMuscles: {
      ar: 'الصدر والترايسبس والكور',
      en: 'Chest, Triceps, Core',
    },
    cues: {
      ar: [
        'حط إيدك على بنش أو سطح ثابت بعرض أوسع من الكتف بشوية',
        'جسمك خط مستقيم من الراس للكعب مع شد البطن والمؤخرة',
        'المس حافة البنش بأسفل صدرك ثم ادفع',
      ],
      en: [
        'Place hands slightly wider than shoulders on a sturdy bench',
        'Hold a rigid plank line by bracing abs and glutes',
        'Touch lower chest to the edge and press cleanly',
      ],
    },
    mistakes: {
      ar: ['سقوط الوسط لتحت', 'نصف عدة بدون نزول كامل'],
      en: ['Letting the hips sag', 'Half reps without full range of motion'],
    },
    jointStress: ['wrist', 'shoulder'],
    videoSearchQuery: 'incline push up proper form',
  },
  {
    id: 'standard_pushup',
    name: {
      ar: 'ضغط عادي على الأرض',
      en: 'Standard Push-Up',
    },
    dayGroup: 'push',
    pattern: 'horizontal_push',
    equipment: ['bodyweight'],
    trackingType: 'bodyweight_reps',
    ladderId: 'pushup',
    ladderLevel: 1,
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 90,
    primaryMuscles: {
      ar: 'الصدر والترايسبس والكتف الأمامي والكور',
      en: 'Chest, Triceps, Anterior Delts, Core',
    },
    cues: {
      ar: [
        'إيدك تحت الكتف والكوع راجع بزاوية 45 درجة وقت النزول',
        'شد البطن عشان أسفل ظهرك مايقوسش',
        'انزل لحد ما صدرك يقرب من الأرض وبعدين افرد للآخر فوق',
      ],
      en: [
        'Stack hands under shoulders and angle elbows 45 degrees back',
        'Brace core so lower back stays neutral',
        'Lower chest near the floor and press to full protraction',
      ],
    },
    mistakes: {
      ar: ['تقديم الرأس لتحت قبل الصدر', 'فتح الكوع لبرة زيادة'],
      en: ['Dropping the head before the chest', 'Flaring elbows wide'],
    },
    jointStress: ['wrist', 'shoulder', 'elbow'],
    videoSearchQuery: 'perfect push up form tutorial',
  },
  {
    id: 'decline_pushup',
    name: {
      ar: 'ضغط والرجلين على مكان عالي',
      en: 'Decline Push-Up',
    },
    dayGroup: 'push',
    pattern: 'horizontal_push',
    equipment: ['bodyweight'],
    trackingType: 'bodyweight_reps',
    ladderId: 'pushup',
    ladderLevel: 2,
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 90,
    primaryMuscles: {
      ar: 'أعلى الصدر والكتف الأمامي والترايسبس',
      en: 'Upper Chest, Anterior Delts, Triceps',
    },
    cues: {
      ar: [
        'ارفع مشط رجلك على بنش وحافظ على جسم مشدود',
        'انزل بصدرك لقدام شوية بين إيديك',
        'تحكم في النزول لمدة ثانيتين',
      ],
      en: [
        'Elevate feet on a bench while keeping torso rigid',
        'Shift shoulders slightly forward as you lower',
        'Control a steady 2-second descent',
      ],
    },
    mistakes: {
      ar: ['تقويس أسفل الظهر', 'استعجال العدات'],
      en: ['Arching the lower back', 'Rushing through reps'],
    },
    jointStress: ['wrist', 'shoulder'],
    videoSearchQuery: 'decline push up proper form',
  },
  {
    id: 'shoulder_press_machine',
    name: {
      ar: 'دفع كتف على الجهاز',
      en: 'Shoulder Press Machine',
    },
    dayGroup: 'push',
    pattern: 'vertical_push',
    equipment: ['machines'],
    trackingType: 'weight_reps',
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 90,
    primaryMuscles: {
      ar: 'الكتف الأمامي والجانبي والترايسبس',
      en: 'Anterior & Lateral Delts, Triceps',
    },
    cues: {
      ar: [
        'اضبط الكرسي بحيث المقابض عند مستوى دقنك',
        'اسند ظهرك بالكامل على المسند وشد بطنك',
        'ادفع لفوق بتحكم وانزل لحد مستوى الودان',
      ],
      en: [
        'Align handles around chin height at the start',
        'Keep upper back pressed against the pad and brace abs',
        'Press overhead smoothly and lower to ear level',
      ],
    },
    mistakes: {
      ar: ['قوس زيادة في أسفل الظهر', 'خطف الوزن بسرعة'],
      en: ['Excessive lower-back arching', 'Jerking the weight up'],
    },
    jointStress: ['shoulder', 'elbow'],
    videoSearchQuery: 'machine shoulder press proper form',
  },
  {
    id: 'dumbbell_ohp',
    name: {
      ar: 'دفع كتف بالدمبلز',
      en: 'Dumbbell Overhead Press',
    },
    dayGroup: 'push',
    pattern: 'vertical_push',
    equipment: ['dumbbells'],
    trackingType: 'weight_reps',
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 90,
    primaryMuscles: {
      ar: 'الكتف الأمامي والجانبي والترايسبس والكور',
      en: 'Shoulders, Triceps, Core',
    },
    cues: {
      ar: [
        'لف كوعك لقدام شوية بزاوية 30 درجة مش على خط واحد مع الكتف',
        'شد البطن والمؤخرة عشان ما تميلش لورا',
        'ادفع الدمبلز في خط مستقيم فوق راسك',
      ],
      en: [
        'Keep elbows slightly forward in the scapular plane (30 deg)',
        'Brace abs and glutes so ribs do not flare',
        'Press straight overhead until biceps align near ears',
      ],
    },
    mistakes: {
      ar: ['ترجيع الظهر لورا', 'فتح الكوع بالكامل للجنب'],
      en: ['Leaning back excessively', 'Flaring elbows straight out'],
    },
    jointStress: ['shoulder', 'lower_back', 'wrist'],
    videoSearchQuery: 'dumbbell shoulder press proper form',
  },
  {
    id: 'pike_pushup',
    name: {
      ar: 'ضغط كتف بوزن الجسم (Pike)',
      en: 'Pike Push-Up',
    },
    dayGroup: 'push',
    pattern: 'vertical_push',
    equipment: ['bodyweight'],
    trackingType: 'bodyweight_reps',
    defaultSets: 3,
    repRange: [6, 10],
    restSeconds: 90,
    primaryMuscles: {
      ar: 'الكتف الأمامي والترايسبس',
      en: 'Shoulders, Triceps',
    },
    cues: {
      ar: [
        'ارفع الوسط لفوق على شكل حرف V مقلوب',
        'انزل براسك لقدام كأنك بترسم مثلث بين راسك وإيديك',
        'ادفع لفوق وارجع ببطء',
      ],
      en: [
        'Pike hips high into an inverted V position',
        'Lower crown of head forward ahead of your hands',
        'Press back up cleanly through the shoulders',
      ],
    },
    mistakes: {
      ar: ['النزول بين الإيدين بالظبط بدل لقدام', 'تني الركبة زيادة'],
      en: ['Lowering straight between hands instead of forward', 'Bending knees excessively'],
    },
    jointStress: ['shoulder', 'wrist'],
    videoSearchQuery: 'pike push up proper form tutorial',
  },
  {
    id: 'dip_support_hold',
    name: {
      ar: 'ثبات فوق المتوازي',
      en: 'Parallel Bar Support Hold',
    },
    dayGroup: 'push',
    pattern: 'dip_pattern',
    equipment: ['dip_station'],
    trackingType: 'time',
    ladderId: 'dip',
    ladderLevel: 0,
    defaultSets: 3,
    timeTargetSec: 30,
    restSeconds: 90,
    primaryMuscles: {
      ar: 'الكتف والصدر والترايسبس وثبات الكور',
      en: 'Shoulders, Chest, Triceps, Core Stability',
    },
    cues: {
      ar: [
        'افرد كوعك بالكامل وادفع كتفك لتحت بعيد عن ودانك',
        'شد البطن والرجلين مع بعض من غير ما تتمرجح',
        'خلي نظرك لقدام وتنفس بهدوء',
      ],
      en: [
        'Lock elbows and actively depress shoulders away from ears',
        'Squeeze abs and legs together to prevent swinging',
        'Look forward and breathe steadily',
      ],
    },
    mistakes: {
      ar: ['الغطس بالرقبة بين الكتفين', 'تني الكوع أثناء الثبات'],
      en: ['Sinking neck between shoulders', 'Soft bent elbows'],
    },
    jointStress: ['shoulder', 'wrist'],
    videoSearchQuery: 'parallel bar support hold calisthenics',
  },
  {
    id: 'dip_negatives',
    name: {
      ar: 'متوازي نزول بطيء',
      en: 'Dip Negatives (5s Lower)',
    },
    dayGroup: 'push',
    pattern: 'dip_pattern',
    equipment: ['dip_station'],
    trackingType: 'bodyweight_reps',
    ladderId: 'dip',
    ladderLevel: 1,
    defaultSets: 3,
    repRange: [5, 6],
    restSeconds: 120,
    primaryMuscles: {
      ar: 'أسفل الصدر والترايسبس والكتف',
      en: 'Lower Chest, Triceps, Anterior Delts',
    },
    cues: {
      ar: [
        'ابدأ من فوق بالوقوف على مسند أو نطة خفيفة للثبات',
        'انزل ببطء شديد تعد 5 ثواني لحد ما الكتف يساوي الكوع',
        'اطلع برجلك على المسند وكرر من غير ما تعافر لفوق',
      ],
      en: [
        'Start at full lockout using a step',
        'Lower for a slow 5 seconds until shoulders reach elbow height',
        'Step back up smoothly and repeat',
      ],
    },
    mistakes: {
      ar: ['النزول بسرعة أقل من ثانيتين', 'النزول بعمق مبالغ يوجع الكتف'],
      en: ['Dropping down too fast', 'Going overly deep into shoulder strain'],
    },
    jointStress: ['shoulder', 'elbow'],
    videoSearchQuery: 'negative dips progression calisthenics',
  },
  {
    id: 'assisted_dips',
    name: {
      ar: 'متوازي بمساعدة أستك أو جهاز',
      en: 'Assisted Parallel Bar Dips',
    },
    dayGroup: 'push',
    pattern: 'dip_pattern',
    equipment: ['dip_station'],
    trackingType: 'assisted_or_weighted',
    ladderId: 'dip',
    ladderLevel: 2,
    defaultSets: 3,
    repRange: [6, 10],
    restSeconds: 120,
    primaryMuscles: {
      ar: 'الصدر والترايسبس والكتف الأمامي',
      en: 'Chest, Triceps, Anterior Delts',
    },
    cues: {
      ar: [
        'ميل بجذعك لقدام شوية وخلي كوعك راجع لورا',
        'انزل لحد زاوية 90 في الكوع وبعدين ادفع لفوق',
        'سجل قيمة المساعدة بالسالب مثلاً -15 كجم',
      ],
      en: [
        'Lean torso slightly forward and keep elbows tracking back',
        'Lower to 90 degrees at the elbow then press to lockout',
        'Log assistance weight as negative kg (e.g., -15)',
      ],
    },
    mistakes: {
      ar: ['فتح الكوع لبرة', 'سقوط الكتفين لقدام في النزول'],
      en: ['Flaring elbows wide', 'Rolling shoulders forward at the bottom'],
    },
    jointStress: ['shoulder', 'elbow'],
    videoSearchQuery: 'assisted dips proper form',
  },
  {
    id: 'bodyweight_dips',
    name: {
      ar: 'متوازي كامل بوزن الجسم',
      en: 'Parallel Bar Dips',
    },
    dayGroup: 'push',
    pattern: 'dip_pattern',
    equipment: ['dip_station'],
    trackingType: 'assisted_or_weighted',
    ladderId: 'dip',
    ladderLevel: 3,
    defaultSets: 3,
    repRange: [6, 10],
    restSeconds: 120,
    primaryMuscles: {
      ar: 'الصدر والترايسبس والكتف الأمامي',
      en: 'Chest, Triceps, Anterior Delts',
    },
    cues: {
      ar: [
        'ثبت الكتفين لتحت قبل النزول',
        'انزل بتحكم لحد ما الكتف يوازي الكوع تقريباً',
        'ادفع لفوق لحد فرد الكوع بالكامل',
      ],
      en: [
        'Depress shoulders before initiating descent',
        'Lower until upper arm is roughly parallel to floor',
        'Press to full lockout without shrugging',
      ],
    },
    mistakes: {
      ar: ['المرجحة بالرجلين', 'عدم النزول للمدى الكامل'],
      en: ['Kipping with the legs', 'Cutting depth short'],
    },
    jointStress: ['shoulder', 'elbow'],
    videoSearchQuery: 'parallel bar dips calisthenics form',
  },
  {
    id: 'lateral_raise',
    name: {
      ar: 'رفرفة كتف جانبي',
      en: 'Dumbbell Lateral Raise',
    },
    dayGroup: 'push',
    pattern: 'lateral_shoulder',
    equipment: ['dumbbells'],
    trackingType: 'weight_reps',
    defaultSets: 3,
    repRange: [12, 15],
    restSeconds: 60,
    primaryMuscles: {
      ar: 'الكتف الجانبي',
      en: 'Lateral Deltoids',
    },
    cues: {
      ar: [
        'اسحب الدمبلز لبرة كأنك بتبعدها عن جسمك مش لفوق بس',
        'الكوع مثني تنية خفيفة ومستوى الكوع أعلى من الإيد بشوية',
        'انزل ببطء بدون ما تخبط الدمبلز في فخدك',
      ],
      en: [
        'Reach dumbbells out toward the walls rather than just up',
        'Keep a soft elbow bend with elbows leading the wrists',
        'Lower slowly without bouncing off the thighs',
      ],
    },
    mistakes: {
      ar: ['تمرجح الظهر لرفع وزن تقيل', 'رفع الكتف ناحية الودان (ترابيس)'],
      en: ['Swinging torso to heave heavy weights', 'Shrugging traps upward'],
    },
    jointStress: ['shoulder'],
    videoSearchQuery: 'dumbbell lateral raise proper form',
  },
  {
    id: 'band_lateral_raise',
    name: {
      ar: 'رفرفة جانبي بالأستك',
      en: 'Resistance Band Lateral Raise',
    },
    dayGroup: 'push',
    pattern: 'lateral_shoulder',
    equipment: ['bands'],
    trackingType: 'bodyweight_reps',
    defaultSets: 3,
    repRange: [12, 15],
    restSeconds: 60,
    primaryMuscles: {
      ar: 'الكتف الجانبي',
      en: 'Lateral Deltoids',
    },
    cues: {
      ar: [
        'اقف على الأستك بقدم واحدة أو اتنين حسب الشدة',
        'ارفع لحد مستوى الكتف واثبت ثانية فوق',
      ],
      en: [
        'Anchor band under one or both feet for desired tension',
        'Raise to shoulder height with a brief pause at the top',
      ],
    },
    mistakes: {
      ar: ['استخدام حركة سريعة بدون تحكم'],
      en: ['Snapping reps without eccentric control'],
    },
    jointStress: ['shoulder'],
    videoSearchQuery: 'resistance band lateral raise form',
  },
  {
    id: 'triceps_pushdown',
    name: {
      ar: 'ترايسبس على الكابل',
      en: 'Cable Triceps Pushdown',
    },
    dayGroup: 'push',
    pattern: 'triceps_iso',
    equipment: ['cable'],
    trackingType: 'weight_reps',
    defaultSets: 3,
    repRange: [10, 15],
    restSeconds: 60,
    primaryMuscles: {
      ar: 'الترايسبس',
      en: 'Triceps',
    },
    cues: {
      ar: [
        'لزق الكوع في جنبك طول المجموعة',
        'افرد الساعد لتحت للآخر وارجع ببطء لحد زاوية حادة',
      ],
      en: [
        'Pin upper arms firmly beside your ribs',
        'Extend fully at the bottom and control the return',
      ],
    },
    mistakes: {
      ar: ['تحريك الكوع لقدام ولورا مع الوزن'],
      en: ['Letting elbows drift forward and back'],
    },
    jointStress: ['elbow'],
    videoSearchQuery: 'cable triceps pushdown proper form',
  },
  {
    id: 'diamond_pushup',
    name: {
      ar: 'ضغط ضيق للترايسبس',
      en: 'Close-Grip Push-Up',
    },
    dayGroup: 'push',
    pattern: 'triceps_iso',
    equipment: ['bodyweight'],
    trackingType: 'bodyweight_reps',
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 75,
    primaryMuscles: {
      ar: 'الترايسبس والصدر الداخلي',
      en: 'Triceps, Inner Chest',
    },
    cues: {
      ar: [
        'قرب إيديك لبعض على عرض أضيق من الكتف (أو اعملها على بنش لو صعبة)',
        'خلي الكوع لازق في الجنب وقت النزول',
      ],
      en: [
        'Place hands narrower than shoulder width (elevate on bench if needed)',
        'Keep elbows tucked close to the ribs',
      ],
    },
    mistakes: {
      ar: ['لف المعصم بطريقة تسبب ألم'],
      en: ['Forcing wrists into an uncomfortable inward angle'],
    },
    jointStress: ['wrist', 'elbow'],
    videoSearchQuery: 'close grip push up triceps form',
  },

  // ==================== PULL ====================
  {
    id: 'lat_pulldown',
    name: {
      ar: 'سحب عالي أمامي (Lat Pulldown)',
      en: 'Lat Pulldown',
    },
    dayGroup: 'pull',
    pattern: 'vertical_pull',
    equipment: ['cable'],
    trackingType: 'weight_reps',
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 120,
    primaryMuscles: {
      ar: 'المجنص والظهر العلوي والبايسبس',
      en: 'Lats, Upper Back, Biceps',
    },
    cues: {
      ar: [
        'اسحب كتفك لتحت الأول قبل ما تتني كوعك',
        'تخيل إنك بتسحب بكوعك لتحت ناحية وسطك لحد ما البار يقرب لأعلى الصدر',
        'افرد دراعك بالكامل لفوق بين كل عدة بتحكم',
      ],
      en: [
        'Depress shoulder blades first before bending the elbows',
        'Drive elbows down toward your hips until bar nears upper chest',
        'Reach to a full overhead stretch under control on every rep',
      ],
    },
    mistakes: {
      ar: [
        'ترجيع الظهر لورا بزاوية كبيرة بالزخم',
        'سحب البار ورا الرقبة',
      ],
      en: [
        'Swinging torso far backward using momentum',
        'Pulling the bar behind the neck',
      ],
    },
    jointStress: ['shoulder', 'elbow'],
    videoSearchQuery: 'lat pulldown proper form tutorial',
  },
  {
    id: 'seated_cable_row',
    name: {
      ar: 'سحب أرضي جالس على الكابل',
      en: 'Seated Cable Row',
    },
    dayGroup: 'pull',
    pattern: 'horizontal_pull',
    equipment: ['cable'],
    trackingType: 'weight_reps',
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 90,
    primaryMuscles: {
      ar: 'منتصف الظهر والمجنص والبايسبس',
      en: 'Mid-Back, Rhomboids, Lats, Biceps',
    },
    cues: {
      ar: [
        'اقعد بظهر مفرود واسحب السرة لجوه بخفة',
        'اسحب المقبض ناحية أسفل البطن واضم لوحي الكتف ثانية',
        'سيب كتفك يتمدد لقدام في النهاية من غير ما تقوس الظهر',
      ],
      en: [
        'Sit tall with a neutral spine and light core brace',
        'Pull handle toward lower navel and squeeze shoulder blades',
        'Allow shoulders to protract forward slightly without rounding lower back',
      ],
    },
    mistakes: {
      ar: ['المرجحة بأسفل الظهر لقدام ولورا'],
      en: ['Rocking torso back and forth to swing the stack'],
    },
    jointStress: ['lower_back', 'elbow'],
    videoSearchQuery: 'seated cable row proper form',
  },
  {
    id: 'dumbbell_row',
    name: {
      ar: 'سحب بالدمبل (منشار)',
      en: 'One-Arm Dumbbell Row',
    },
    dayGroup: 'pull',
    pattern: 'horizontal_pull',
    equipment: ['dumbbells', 'bench'],
    trackingType: 'weight_reps',
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 90,
    primaryMuscles: {
      ar: 'المجنص ومنتصف الظهر',
      en: 'Lats, Mid-Back, Rear Delts',
    },
    cues: {
      ar: [
        'اسند إيدك وركبتك على البنش وظهرك مفرود موازي للأرض تقريباً',
        'اسحب الدمبل بقوس خفيف ناحية جيب البنطلون مش ناحية الصدر',
      ],
      en: [
        'Brace hand and knee on bench with a flat neutral back',
        'Row dumbbell back toward your hip pocket rather than straight up',
      ],
    },
    mistakes: {
      ar: ['لف الجذع لفوق عشان ترفع الدمبل'],
      en: ['Twisting the torso open to yank heavier weight'],
    },
    jointStress: ['lower_back'],
    videoSearchQuery: 'one arm dumbbell row proper form',
  },
  {
    id: 'dead_hang',
    name: {
      ar: 'تعلّق حر في العقلة (Dead Hang)',
      en: 'Bar Dead Hang',
    },
    dayGroup: 'pull',
    pattern: 'vertical_pull',
    equipment: ['pullup_bar'],
    trackingType: 'time',
    ladderId: 'pullup',
    ladderLevel: 0,
    defaultSets: 3,
    timeTargetSec: 30,
    restSeconds: 90,
    primaryMuscles: {
      ar: 'قوة القبضة والكتف والكور',
      en: 'Grip Strength, Shoulders, Core',
    },
    cues: {
      ar: [
        'امسك البار بعرض أوسع من الكتف بشوية وقبضة كاملة بالصباع الكبير',
        'شد البطن وخلي رجليك قدامك شوية (Hollow) من غير مرجحة',
        'ركز على التنفس الهادئ وثبات القبضة',
      ],
      en: [
        'Grip bar slightly wider than shoulders with thumb wrapped around',
        'Keep legs slightly in front with ribs tucked down',
        'Breathe calmly and build steady grip endurance',
      ],
    },
    mistakes: {
      ar: ['المرجحة أو تقويس الظهر لورا'],
      en: ['Swinging or flaring ribs out'],
    },
    jointStress: ['shoulder'],
    videoSearchQuery: 'dead hang pull up bar progression',
  },
  {
    id: 'inverted_row',
    name: {
      ar: 'سحب معكوس بوزن الجسم (أسترالي)',
      en: 'Inverted Row',
    },
    dayGroup: 'pull',
    pattern: 'horizontal_pull',
    equipment: ['bodyweight'],
    trackingType: 'bodyweight_reps',
    ladderId: 'pullup',
    ladderLevel: 1,
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 90,
    primaryMuscles: {
      ar: 'أعلى الظهر ومنتصفه والبايسبس والكور',
      en: 'Upper Back, Mid-Back, Biceps, Core',
    },
    cues: {
      ar: [
        'استخدم بار واطي في جهاز السميث أو العقلة المنخفضة',
        'حافظ على جسمك خط مستقيم بشد البطن والمؤخرة',
        'اسحب صدرك للبار واضم لوحي الكتف فوق ثانية',
      ],
      en: [
        'Use a low bar (Smith machine or rack bar at waist height)',
        'Keep body in a straight plank by squeezing abs and glutes',
        'Pull chest to bar and pause briefly at the top',
      ],
    },
    mistakes: {
      ar: ['تقديم الوسط أو سقوطه لتحت', 'رفع الدقن لفوق عشان تعوض'],
      en: ['Sagging hips', 'Craning neck toward the bar'],
    },
    jointStress: ['elbow', 'shoulder'],
    videoSearchQuery: 'inverted row proper form tutorial',
  },
  {
    id: 'pullup_negatives',
    name: {
      ar: 'عقلة نزول بطيء (5 ثواني)',
      en: 'Pull-Up Negatives (5s Lower)',
    },
    dayGroup: 'pull',
    pattern: 'vertical_pull',
    equipment: ['pullup_bar'],
    trackingType: 'bodyweight_reps',
    ladderId: 'pullup',
    ladderLevel: 2,
    defaultSets: 3,
    repRange: [5, 5],
    restSeconds: 120,
    primaryMuscles: {
      ar: 'المجنص والظهر العلوي والبايسبس',
      en: 'Lats, Upper Back, Biceps',
    },
    cues: {
      ar: [
        'اطلع على بنش أو صندوق عشان تبدأ ودقنك فوق البار',
        'انزل ببطء تام تعد 5 ثواني متواصلة لحد فرد الذراع للآخر',
      ],
      en: [
        'Step up from a box so your chin starts above the bar',
        'Lower continuously for a controlled 5 seconds to full hang',
      ],
    },
    mistakes: {
      ar: ['السقوط السريع في النص التاني من النزلة'],
      en: ['Dropping rapidly through the bottom half'],
    },
    jointStress: ['elbow', 'shoulder'],
    videoSearchQuery: 'pull up negatives calisthenics progression',
  },
  {
    id: 'assisted_pullup',
    name: {
      ar: 'عقلة بمساعدة أستك أو جهاز',
      en: 'Assisted Pull-Up',
    },
    dayGroup: 'pull',
    pattern: 'vertical_pull',
    equipment: ['pullup_bar'],
    trackingType: 'assisted_or_weighted',
    ladderId: 'pullup',
    ladderLevel: 3,
    defaultSets: 3,
    repRange: [6, 8],
    restSeconds: 120,
    primaryMuscles: {
      ar: 'المجنص وأعلى الظهر والبايسبس',
      en: 'Lats, Upper Back, Biceps',
    },
    cues: {
      ar: [
        'ابدأ من فرد كامل، اسحب الكتف لتحت ثم اطلع بصدرك للبار',
        'سجل قيمة المساعدة بالسالب مثلاً -20 كجم',
      ],
      en: [
        'Start from dead hang, depress scapulae, pull chest toward bar',
        'Log machine or band assistance as negative kg',
      ],
    },
    mistakes: {
      ar: ['نص عدة من غير ما تفرد لتحت بالكامل'],
      en: ['Cutting the bottom stretch short'],
    },
    jointStress: ['elbow', 'shoulder'],
    videoSearchQuery: 'assisted pull up proper form',
  },
  {
    id: 'pullup',
    name: {
      ar: 'عقلة كاملة بوزن الجسم',
      en: 'Strict Pull-Up',
    },
    dayGroup: 'pull',
    pattern: 'vertical_pull',
    equipment: ['pullup_bar'],
    trackingType: 'assisted_or_weighted',
    ladderId: 'pullup',
    ladderLevel: 4,
    defaultSets: 3,
    repRange: [6, 10],
    restSeconds: 120,
    primaryMuscles: {
      ar: 'المجنص والظهر العلوي والبايسبس والقبضة',
      en: 'Lats, Upper Back, Biceps, Grip',
    },
    cues: {
      ar: [
        'ابدأ من فرد ذراع كامل في كل عدة',
        'ادفع الصدر لفوق ناحية البار ومش بس الدقن',
        'حافظ على شد البطن بدون مرجحة بالركب',
      ],
      en: [
        'Initiate each rep from a clean dead hang',
        'Drive chest toward bar without kipping knees',
        'Control the descent back to full extension',
      ],
    },
    mistakes: {
      ar: ['استخدام مرجحة الرجلين', 'نصف عدات'],
      en: ['Kipping with legs', 'Half reps'],
    },
    jointStress: ['elbow', 'shoulder'],
    videoSearchQuery: 'strict pull up form tutorial',
  },
  {
    id: 'face_pull',
    name: {
      ar: 'فيس بول للكتف الخلفي (Face Pull)',
      en: 'Cable Face Pull',
    },
    dayGroup: 'pull',
    pattern: 'rear_delt',
    equipment: ['cable'],
    trackingType: 'weight_reps',
    defaultSets: 3,
    repRange: [12, 15],
    restSeconds: 60,
    primaryMuscles: {
      ar: 'الكتف الخلفي وأعلى الظهر والمدورات',
      en: 'Rear Delts, Upper Traps, Rotator Cuff',
    },
    cues: {
      ar: [
        'ارفع البكرة لمستوى الوجه وامسك الحبل بقبضة محايدة',
        'اسحب الحبل ناحية الجبهة وافتح الإيدين لبرة كأنك بتعمل وضع Double Biceps',
      ],
      en: [
        'Set pulley to face height and grab rope thumbs-back',
        'Pull toward forehead while externally rotating forearms',
      ],
    },
    mistakes: {
      ar: ['وزن تقيل يخلي الظهر يميل لورا'],
      en: ['Going too heavy and leaning back'],
    },
    jointStress: ['shoulder'],
    videoSearchQuery: 'cable face pull proper form',
  },
  {
    id: 'band_pull_apart',
    name: {
      ar: 'فتح أستك للكتف الخلفي',
      en: 'Band Pull-Apart',
    },
    dayGroup: 'pull',
    pattern: 'rear_delt',
    equipment: ['bands'],
    trackingType: 'bodyweight_reps',
    defaultSets: 3,
    repRange: [15, 20],
    restSeconds: 60,
    primaryMuscles: {
      ar: 'الكتف الخلفي وأعلى الظهر',
      en: 'Rear Delts, Mid-Traps',
    },
    cues: {
      ar: [
        'افرد دراعك قدامك واسحب الأستك لحد ما يلمس الصدر',
        'ثبت الكتف لتحت وركز على ضم لوحي الكتف',
      ],
      en: [
        'Hold arms straight in front and pull band across chest',
        'Keep shoulders down and squeeze shoulder blades together',
      ],
    },
    mistakes: {
      ar: ['رفع الكتفين لفوق'],
      en: ['Shrugging shoulders up'],
    },
    jointStress: [],
    videoSearchQuery: 'band pull apart proper form',
  },
  {
    id: 'biceps_curl',
    name: {
      ar: 'تبادل بايسبس بالدمبل أو الكابل',
      en: 'Dumbbell Biceps Curl',
    },
    dayGroup: 'pull',
    pattern: 'biceps_iso',
    equipment: ['dumbbells'],
    trackingType: 'weight_reps',
    defaultSets: 3,
    repRange: [10, 15],
    restSeconds: 60,
    primaryMuscles: {
      ar: 'البايسبس والساعد',
      en: 'Biceps, Forearms',
    },
    cues: {
      ar: [
        'ثبت كوعك في جنبك من غير ما يرجع لورا أو يطلع لقدام كتير',
        'انزل ببطء تام لحد فرد الكوع بالكامل',
      ],
      en: [
        'Keep elbows steady at your sides',
        'Lower smoothly all the way down for a full stretch',
      ],
    },
    mistakes: {
      ar: ['مرجحة الظهر لرفع وزن تقيل'],
      en: ['Swinging hips to curl excess weight'],
    },
    jointStress: ['elbow', 'wrist'],
    videoSearchQuery: 'dumbbell biceps curl proper form',
  },

  // ==================== LEGS ====================
  {
    id: 'leg_press',
    name: {
      ar: 'دفع رجل على الجهاز (Leg Press)',
      en: 'Leg Press Machine',
    },
    dayGroup: 'legs',
    pattern: 'squat_pattern',
    equipment: ['machines'],
    trackingType: 'weight_reps',
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 120,
    primaryMuscles: {
      ar: 'الأماميات والأرداف',
      en: 'Quads, Glutes',
    },
    cues: {
      ar: [
        'حط رجليك بعرض الكتف تقريباً وافتح المشط لبرة شوية',
        'انزل بعمق كامل طالما أسفل ظهرك لازق على الكرسي ومابيترفعش',
        'ادفع بدون ما تقفل الركبة للآخر بعنف',
      ],
      en: [
        'Place feet shoulder-width apart with toes slightly turned out',
        'Lower as deep as possible while keeping lower back flat on pad',
        'Press up without locking knees out violently',
      ],
    },
    mistakes: {
      ar: [
        'انحناء أسفل الظهر وانفصاله عن الكرسي في النزول',
        'قفل الركب للآخر بوزن تقيل',
      ],
      en: [
        'Tailbone curling off the seat pad at the bottom',
        'Hyperextending knees at lockout',
      ],
    },
    jointStress: ['knee', 'lower_back'],
    videoSearchQuery: 'leg press machine proper form',
  },
  {
    id: 'goblet_squat',
    name: {
      ar: 'جوبلت سكوات بالدمبل',
      en: 'Goblet Squat',
    },
    dayGroup: 'legs',
    pattern: 'squat_pattern',
    equipment: ['dumbbells'],
    trackingType: 'weight_reps',
    ladderId: 'legs',
    ladderLevel: 0,
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 120,
    primaryMuscles: {
      ar: 'الأماميات والأرداف والكور',
      en: 'Quads, Glutes, Core',
    },
    cues: {
      ar: [
        'امسك الدمبل قدام صدرك بكوع مضموم لجوه',
        'انزل بين ركبك بحيث الركبة تمشي في نفس اتجاه مشط الرجل',
        'حافظ على كعبك ثابت على الأرض',
      ],
      en: [
        'Hold dumbbell vertically against chest with elbows tucked',
        'Sit between your knees keeping knees aligned over toes',
        'Keep whole foot, especially heels, rooted to the floor',
      ],
    },
    mistakes: {
      ar: ['رفع الكعب عن الأرض', 'دخول الركب لجوه'],
      en: ['Heels lifting off the ground', 'Knees caving inward'],
    },
    jointStress: ['knee', 'lower_back'],
    videoSearchQuery: 'goblet squat proper form tutorial',
  },
  {
    id: 'split_squat',
    name: {
      ar: 'سبليت سكوات ثابت (Split Squat)',
      en: 'Bodyweight Split Squat',
    },
    dayGroup: 'legs',
    pattern: 'single_leg',
    equipment: ['bodyweight'],
    trackingType: 'bodyweight_reps',
    ladderId: 'legs',
    ladderLevel: 1,
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 90,
    primaryMuscles: {
      ar: 'الأماميات والأرداف وثبات الحوض',
      en: 'Quads, Glutes, Hip Stability',
    },
    cues: {
      ar: [
        'اقف بخطوة متزنة (مسافة عرض الحوض مش على خط واحد)',
        'انزل بركبتك الخلفية قرب الأرض واطلع بقوة من الرجل الأمامية',
      ],
      en: [
        'Take a hip-width staggered stance like train tracks, not a tightrope',
        'Lower back knee gently near floor and drive through front foot',
      ],
    },
    mistakes: {
      ar: ['وقفة ضيقة جداً بتضيع التوازن', 'خبط الركبة الخلفية في الأرض'],
      en: ['Feet lined up on a tightrope', 'Banging back knee onto floor'],
    },
    jointStress: ['knee'],
    videoSearchQuery: 'split squat proper form',
  },
  {
    id: 'bulgarian_split_squat',
    name: {
      ar: 'بلغاريان سبليت سكوات',
      en: 'Bulgarian Split Squat',
    },
    dayGroup: 'legs',
    pattern: 'single_leg',
    equipment: ['bench'],
    trackingType: 'assisted_or_weighted',
    ladderId: 'legs',
    ladderLevel: 2,
    defaultSets: 3,
    repRange: [8, 10],
    restSeconds: 120,
    primaryMuscles: {
      ar: 'الأماميات والأرداف',
      en: 'Quads, Glutes',
    },
    cues: {
      ar: [
        'سند مشط الرجل الخلفية على البنش وميل بالجذع لقدام حاجة بسيطة',
        'انزل بتحكم لحد ما الفخد الأمامي يوازي الأرض ثم ادفع',
        'سجل الوزن المضاف لو ماسك دمبلز (0 لو بوزن الجسم)',
      ],
      en: [
        'Rest rear laces on bench with slight forward torso lean',
        'Lower until front thigh is parallel then drive back up',
        'Log added dumbbell load (or 0 for bodyweight)',
      ],
    },
    mistakes: {
      ar: ['الوقوف بعيد أوي عن البنش', 'دخول الركبة الأمامية لجوه'],
      en: ['Standing too far from the bench', 'Front knee collapsing inward'],
    },
    jointStress: ['knee'],
    videoSearchQuery: 'bulgarian split squat proper form',
  },
  {
    id: 'dumbbell_rdl',
    name: {
      ar: 'ديدليفت روماني بالدمبلز (RDL)',
      en: 'Dumbbell Romanian Deadlift',
    },
    dayGroup: 'legs',
    pattern: 'hinge_pattern',
    equipment: ['dumbbells'],
    trackingType: 'weight_reps',
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 120,
    primaryMuscles: {
      ar: 'الخلفيات والأرداف وأسفل الظهر',
      en: 'Hamstrings, Glutes, Lower Back',
    },
    cues: {
      ar: [
        'اثني الركبة تنية خفيفة ثابتة من أول المجموعة لآخرها',
        'ازق الحوض لورا كأنك بتقفل باب عربية بوسطك لحد نص الساق',
        'خلي الدمبلز لازقين في رجلك طول الحركة والظهر مفرود',
      ],
      en: [
        'Keep a soft, fixed knee bend from start to finish',
        'Push hips straight back until a deep hamstring stretch around mid-shin',
        'Keep dumbbells gliding close to legs with a neutral spine',
      ],
    },
    mistakes: {
      ar: ['تدوير أسفل الظهر عشان تنزل أعمق', 'إبعاد الدمبلز عن الجسم'],
      en: ['Rounding lower back to reach lower', 'Letting dumbbells drift forward'],
    },
    jointStress: ['lower_back'],
    videoSearchQuery: 'dumbbell romanian deadlift proper form',
  },
  {
    id: 'glute_bridge_bw',
    name: {
      ar: 'رفع الحوض بوزن الجسم (Glute Bridge)',
      en: 'Single-Leg Glute Bridge',
    },
    dayGroup: 'legs',
    pattern: 'hinge_pattern',
    equipment: ['bodyweight'],
    trackingType: 'bodyweight_reps',
    defaultSets: 3,
    repRange: [10, 15],
    restSeconds: 75,
    primaryMuscles: {
      ar: 'الأرداف والخلفيات والكور',
      en: 'Glutes, Hamstrings, Core',
    },
    cues: {
      ar: [
        'اضغط بكعب الرجل على الأرض وارفع الحوض بشد الأرداف مش بتقويس الظهر',
        'اثبت ثانية فوق ثم انزل بتحكم',
      ],
      en: [
        'Drive through heel and squeeze glutes at top without flaring ribs',
        'Pause 1 second at top and lower smoothly',
      ],
    },
    mistakes: {
      ar: ['الرفع من أسفل الظهر بدل الأرداف'],
      en: ['Hyperextending lower back instead of squeezing glutes'],
    },
    jointStress: [],
    videoSearchQuery: 'single leg glute bridge form',
  },
  {
    id: 'leg_curl',
    name: {
      ar: 'خلفيات على الجهاز (Leg Curl)',
      en: 'Leg Curl Machine',
    },
    dayGroup: 'legs',
    pattern: 'hamstring_iso',
    equipment: ['machines'],
    trackingType: 'weight_reps',
    defaultSets: 3,
    repRange: [10, 15],
    restSeconds: 75,
    primaryMuscles: {
      ar: 'العضلة الخلفية للفخذ',
      en: 'Hamstrings',
    },
    cues: {
      ar: [
        'اضبط المحور عند مفصل الركبة بالظبط',
        'ثبت الحوض على الكرسي واسحب للآخر ثم انزل ببطء',
      ],
      en: [
        'Align machine pivot directly with your knee joint',
        'Keep hips pinned to seat and control the 2-second return',
      ],
    },
    mistakes: {
      ar: ['رفع الحوض عن الكرسي عند البداية'],
      en: ['Lifting hips off the pad to start the curl'],
    },
    jointStress: ['knee'],
    videoSearchQuery: 'seated or lying leg curl proper form',
  },
  {
    id: 'standing_calf_raise',
    name: {
      ar: 'سمانة واقف',
      en: 'Standing Calf Raise',
    },
    dayGroup: 'legs',
    pattern: 'calf_iso',
    equipment: ['bodyweight'],
    trackingType: 'assisted_or_weighted',
    defaultSets: 3,
    repRange: [12, 18],
    restSeconds: 60,
    primaryMuscles: {
      ar: 'السمانة',
      en: 'Calves',
    },
    cues: {
      ar: [
        'اقف على حافة ستيب واثبت ثانيتين تحت في التمدد وثانية فوق على أطراف الأصابع',
        'ماتنطش بسرعة؛ الكعب ينزل ببطء',
      ],
      en: [
        'Stand on a step edge; pause 2s in full bottom stretch and 1s at peak',
        'Avoid bouncing off the Achilles tendon',
      ],
    },
    mistakes: {
      ar: ['حركة سريعة بدون تثبيت تحت'],
      en: ['Bouncing rapidly with half range of motion'],
    },
    jointStress: [],
    videoSearchQuery: 'standing calf raise proper form',
  },

  // ==================== CORE TRACK ====================
  {
    id: 'dead_bug',
    name: {
      ar: 'ديد باج لثبات الكور (Dead Bug)',
      en: 'Dead Bug',
    },
    dayGroup: 'core',
    pattern: 'core_stability',
    equipment: ['bodyweight'],
    trackingType: 'bodyweight_reps',
    ladderId: 'core_stability',
    ladderLevel: 0,
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 60,
    primaryMuscles: {
      ar: 'البطن العميقة وثبات أسفل الظهر',
      en: 'Deep Core, Anti-Extension Stability',
    },
    cues: {
      ar: [
        'الزق أسفل ظهرك في الأرض بالكامل قبل ما تبدأ (مايبقاش فيه فراغ)',
        'افرد دراع عكس رجل ببطء مع زفير طويل، وارجع قبل ما ظهرك يترفع',
      ],
      en: [
        'Press lower back flat into the floor with zero gap',
        'Extend opposite arm and leg slowly while exhaling fully',
      ],
    },
    mistakes: {
      ar: ['انفصال أسفل الظهر عن الأرض مع فرد الرجل'],
      en: ['Letting lower back arch off the mat'],
    },
    jointStress: [],
    videoSearchQuery: 'dead bug exercise proper form',
  },
  {
    id: 'plank',
    name: {
      ar: 'بلانك نشط (RKC Plank)',
      en: 'Active Plank',
    },
    dayGroup: 'core',
    pattern: 'core_stability',
    equipment: ['bodyweight'],
    trackingType: 'time',
    ladderId: 'core_stability',
    ladderLevel: 1,
    defaultSets: 3,
    timeTargetSec: 35,
    restSeconds: 60,
    primaryMuscles: {
      ar: 'الكور بالكامل وثبات الكتف والحوض',
      en: 'Anterior Core, Glutes, Scapular Stability',
    },
    cues: {
      ar: [
        'اسحب كوعك ناحية مشط رجلك بالخيال وشد المؤخرة جامد',
        'ابعد وسطك عن السقوط وحافظ على الرقبة على خط الظهر',
      ],
      en: [
        'Pull elbows mentally toward toes and squeeze glutes hard',
        'Keep pelvis slightly tucked (posterior tilt) so lower back stays flat',
      ],
    },
    mistakes: {
      ar: ['رفع الوسط لفوق أوي أو سقوطه لتحت'],
      en: ['Piking hips too high or sagging lower back'],
    },
    jointStress: ['shoulder', 'lower_back'],
    videoSearchQuery: 'rkc plank proper form tutorial',
  },
  {
    id: 'tuck_hollow_hold',
    name: {
      ar: 'ثبات هولو بركب مثنية (Tuck Hollow)',
      en: 'Tuck Hollow Body Hold',
    },
    dayGroup: 'core',
    pattern: 'core_stability',
    equipment: ['bodyweight'],
    trackingType: 'time',
    ladderId: 'core_stability',
    ladderLevel: 2,
    defaultSets: 3,
    timeTargetSec: 30,
    restSeconds: 60,
    primaryMuscles: {
      ar: 'البطن الأمامية والعميقة (أساس الكالستنكس)',
      en: 'Anterior Core (Calisthenics Foundation)',
    },
    cues: {
      ar: [
        'ارفع الكتفين عن الأرض واثني ركبك ناحية الصدر ومد دراعك لقدام',
        'أهم شرط: أسفل ظهرك يفضل ملزوق في الأرض 100%',
      ],
      en: [
        'Curl upper shoulders off floor, tuck knees, reach arms forward',
        'Non-negotiable: lower back stays glued to the floor',
      ],
    },
    mistakes: {
      ar: ['فراغ تحت أسفل الظهر', 'شد الرقبة للداخل بعنف'],
      en: ['Lower back lifting off mat', 'Pulling chin harshly with neck strain'],
    },
    jointStress: [],
    videoSearchQuery: 'tuck hollow body hold calisthenics',
  },
  {
    id: 'full_hollow_hold',
    name: {
      ar: 'ثبات هولو كامل (Hollow Body Hold)',
      en: 'Full Hollow Body Hold',
    },
    dayGroup: 'core',
    pattern: 'core_stability',
    equipment: ['bodyweight'],
    trackingType: 'time',
    ladderId: 'core_stability',
    ladderLevel: 3,
    defaultSets: 3,
    timeTargetSec: 35,
    restSeconds: 75,
    primaryMuscles: {
      ar: 'البطن بالكامل وتوازن الحوض',
      en: 'Full Anterior Core, Pelvic Control',
    },
    cues: {
      ar: [
        'افرد رجليك ودراعك ورا راسك لو ظهرك ثابت، ولو بدأ يترفع ارفع الرجلين لفوق شوية',
        'شد مشط الرجل وضم الفخدين على بعض',
      ],
      en: [
        'Extend legs and arms overhead; raise legs slightly higher if back arches',
        'Point toes and squeeze inner thighs together',
      ],
    },
    mistakes: {
      ar: ['تنزيل الرجلين أوي لدرجة تقويس أسفل الظهر'],
      en: ['Lowering legs too far and losing lumbar contact'],
    },
    jointStress: ['lower_back'],
    videoSearchQuery: 'hollow body hold calisthenics form',
  },
  {
    id: 'lying_leg_raise',
    name: {
      ar: 'رفع رجلين على الأرض',
      en: 'Lying Leg Raises',
    },
    dayGroup: 'core',
    pattern: 'core_flexion',
    equipment: ['bodyweight'],
    trackingType: 'bodyweight_reps',
    ladderId: 'core_flexion',
    ladderLevel: 0,
    defaultSets: 3,
    repRange: [10, 15],
    restSeconds: 60,
    primaryMuscles: {
      ar: 'البطن السفلية ومثنيات الورك',
      en: 'Lower Abs, Hip Flexors',
    },
    cues: {
      ar: [
        'ثبت أسفل ظهرك على الأرض؛ تقدر تثني ركبتك حاجة بسيطة لو الظهر بيتقوس',
        'ارفع ببطء وانزل قبل ما الكعب يلمس الأرض',
      ],
      en: [
        'Keep lower back pressed down; slightly bend knees if back arches',
        'Raise smoothly and lower without resting heels on floor',
      ],
    },
    mistakes: {
      ar: ['تقوس الظهر وخطف العدات بالزخم'],
      en: ['Arching lumbar spine and swinging legs'],
    },
    jointStress: ['lower_back'],
    videoSearchQuery: 'lying leg raises proper form',
  },
  {
    id: 'hanging_knee_raise',
    name: {
      ar: 'رفع ركب وانت متعلّق',
      en: 'Hanging Knee Raises',
    },
    dayGroup: 'core',
    pattern: 'core_flexion',
    equipment: ['pullup_bar'],
    trackingType: 'bodyweight_reps',
    ladderId: 'core_flexion',
    ladderLevel: 1,
    defaultSets: 3,
    repRange: [8, 12],
    restSeconds: 75,
    primaryMuscles: {
      ar: 'البطن السفلية والكور وقوة القبضة',
      en: 'Lower Abs, Core, Grip',
    },
    cues: {
      ar: [
        'ابدأ بتعليق ثابت من غير مرجحة',
        'لف الحوض لفوق بحيث الركب توصل لمستوى الصدر مش مجرد رفع الفخد',
        'انزل ببطء عشان الجسم مايتمرجحش',
      ],
      en: [
        'Start from a still hang with no swing',
        'Curl pelvis upward so knees tuck toward chest rather than just flexing hips',
        'Lower slowly to prevent swinging',
      ],
    },
    mistakes: {
      ar: ['المرجحة بالظهر', 'رفع الرجل لحد زاوية 90 بس من غير لف الحوض'],
      en: ['Swinging body', 'Stopping at 90 degrees without curling the pelvis'],
    },
    jointStress: ['shoulder'],
    videoSearchQuery: 'hanging knee raises proper form',
  },
  {
    id: 'hanging_leg_raise',
    name: {
      ar: 'رفع رجلين مفرودة وانت متعلّق',
      en: 'Hanging Straight Leg Raises',
    },
    dayGroup: 'core',
    pattern: 'core_flexion',
    equipment: ['pullup_bar'],
    trackingType: 'bodyweight_reps',
    ladderId: 'core_flexion',
    ladderLevel: 2,
    defaultSets: 3,
    repRange: [6, 10],
    restSeconds: 90,
    primaryMuscles: {
      ar: 'البطن بالكامل وقوة التماسك (Compression)',
      en: 'Full Abs, Compression Strength',
    },
    cues: {
      ar: [
        'افرد الركب وارفع الرجلين لحد 90 درجة أو أعلى بتحكم',
        'انزل ببطء تام بدون زخم',
      ],
      en: [
        'Keep knees locked and lift straight legs to horizontal or higher',
        'Lower with complete eccentric control',
      ],
    },
    mistakes: {
      ar: ['استخدام مرجحة الكتفين لرفع الرجل'],
      en: ['Using shoulder swing to throw legs up'],
    },
    jointStress: ['shoulder', 'lower_back'],
    videoSearchQuery: 'hanging straight leg raise calisthenics',
  },
  {
    id: 'side_plank',
    name: {
      ar: 'بلانك جانبي (Side Plank)',
      en: 'Side Plank',
    },
    dayGroup: 'core',
    pattern: 'core_antirotation',
    equipment: ['bodyweight'],
    trackingType: 'time',
    ladderId: 'core_antirotation',
    ladderLevel: 0,
    defaultSets: 2,
    timeTargetSec: 30,
    restSeconds: 45,
    primaryMuscles: {
      ar: 'الجناب (Obliques) وثبات الحوض',
      en: 'Obliques, Lateral Core Stability',
    },
    cues: {
      ar: [
        'كوعك تحت كتفك بالظبط وجسمك في خط واحد على الجنب',
        'ارفع الحوض لفوق وما تخليهوش يقع أو يلف لقدام',
        'العب كل ناحية 30 ثانية وسجل وقت الناحية الواحدة',
      ],
      en: [
        'Stack elbow directly under shoulder in a straight side line',
        'Keep hips lifted without letting them drop or roll forward',
        'Hold each side for target seconds and log single-side time',
      ],
    },
    mistakes: {
      ar: ['سقوط الحوض لتحت', 'إبعاد الكوع عن خط الكتف'],
      en: ['Hips sagging toward floor', 'Elbow placed too far away from torso'],
    },
    jointStress: ['shoulder'],
    videoSearchQuery: 'side plank proper form tutorial',
  },
  {
    id: 'pallof_press',
    name: {
      ar: 'بالوف برس لمقاومة الدوران (Pallof Press)',
      en: 'Cable Pallof Press',
    },
    dayGroup: 'core',
    pattern: 'core_antirotation',
    equipment: ['cable'],
    trackingType: 'weight_reps',
    ladderId: 'core_antirotation',
    ladderLevel: 1,
    defaultSets: 2,
    repRange: [10, 12],
    restSeconds: 45,
    primaryMuscles: {
      ar: 'الجناب والكور العميق',
      en: 'Obliques, Anti-Rotation Core',
    },
    cues: {
      ar: [
        'اقف بالجنب قدام الكابل وامسك المقبض قدام منتصف صدرك',
        'ادفع إيدك لقدام واثبت ثانية من غير ما جسمك يلف ناحية الكابل',
      ],
      en: [
        'Stand sideways to pulley with handle at mid-chest',
        'Press arms straight out and resist torso rotation for 1 second',
      ],
    },
    mistakes: {
      ar: ['السماح للكتف بالدوران ناحية البكرة'],
      en: ['Letting shoulders twist toward the cable stack'],
    },
    jointStress: [],
    videoSearchQuery: 'pallof press cable proper form',
  },
];

export function buildExerciseVideoUrl(exercise: Exercise): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(
    exercise.videoSearchQuery,
  )}`;
}
