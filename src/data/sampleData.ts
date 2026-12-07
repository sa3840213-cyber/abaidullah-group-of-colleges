import {
  AcademicRecord,
  CollegeSettings,
  FacultyMember,
  FeeItem,
  GalleryItem,
  Notice,
  Program,
} from '../types/college';

export const SAMPLE_SETTINGS: CollegeSettings = {
  collegeName: 'AbaidUllah Group of Colleges',
  tagline: 'Cultivating disciplined scholarship, scientific inquiry, and ethical leadership for higher education.',
  phone: '+92 302 7246428',
  whatsappNumber: '923027246428',
  email: 'aechaveli@gmail.com',
  address: '[Sample Campus Address — Main Road, Edit in Admin Panel]',
  workingHours: 'Mon – Sat: 08:00 AM – 02:30 PM (Sample Hours)',
  mapEmbedUrl: '',
  mapLinkUrl: '',
  facebookUrl: '',
  instagramUrl: '',
  youtubeUrl: '',
  statsStudents: '1,200+ (Sample)',
  statsTeachers: '45+ (Sample)',
  statsPrograms: '5',
  statsYears: '15+ (Sample)',
  aboutIntro:
    'Sample Overview: AbaidUllah Group of Colleges is committed to delivering structured intermediate education across science, computing, commerce, and humanities streams. Replace this sample introduction in the Admin Panel with your official campus history and accreditation details.',
  mission:
    'Sample Mission: To prepare students for board examinations and professional university entrance through concept-based teaching, regular weekly assessments, and personal academic mentorship.',
  vision:
    'Sample Vision: To serve as a trusted regional center of intermediate learning known for academic discipline, modern laboratories, and character formation.',
  facilities: [
    {
      title: 'Science & Analytical Laboratories',
      description: 'Dedicated physics, chemistry, and biology labs equipped for practical board coursework (Sample description).',
    },
    {
      title: 'Computing & ICS Workstations',
      description: 'Structured computer lab supporting programming fundamentals, database concepts, and digital literacy (Sample description).',
    },
    {
      title: 'Reference Library & Study Hall',
      description: 'Quiet academic reading room stocked with intermediate reference texts and past board papers (Sample description).',
    },
    {
      title: 'Seminar & Examination Auditorium',
      description: 'Multi-purpose hall for career guidance sessions, orientation seminars, and internal examinations (Sample description).',
    },
  ],
  principalName: 'Sample Principal Name',
  principalTitle: 'Principal, AbaidUllah Group of Colleges (Sample)',
  principalPhotoUrl: '/src/assets/images/principal_portrait_1796227940972.jpg',
  principalMessage:
    'Sample Message: Welcome to AbaidUllah Group of Colleges. Our academic framework is built on consistent attendance, attentive faculty guidance, and transparent communication with parents. Every student is encouraged to pursue intellectual curiosity alongside disciplined preparation for their future career. (Edit this message and portrait from the Admin Panel.)',
  heroImageUrl: '',
  heroImagePublicId: '',
  admissionSteps: [
    'Submit the online admission inquiry form or collect the prospectus from the campus admission office.',
    'Attend a brief academic counseling session with your Matriculation / O-Level result card.',
    'Submit required attested documents and complete fee challan verification at the accounts desk.',
    'Receive section assignment, timetable, and orientation schedule prior to the start of classes.',
  ],
  requiredDocuments: [
    'Attested copy of Matriculation / SSC Result Card (2 copies)',
    'Original School Leaving / Character Certificate',
    'Student B-Form / CNIC copy & Father / Guardian CNIC copy',
    '4 recent passport-size photographs with blue or white background',
    'Migration / NOC Certificate (if transferring from another Board)',
  ],
};

export const SAMPLE_PROGRAMS: Program[] = [
  {
    id: 'prog-fsc-med',
    title: 'FSc Pre-Medical',
    code: 'FSC-MED',
    duration: '2 Years (Intermediate)',
    eligibility: 'Matriculation (Science) with Biology — Sample criteria',
    description:
      'Sample Program: Core focus on Biology, Chemistry, and Physics designed for students preparing for medical colleges and allied health sciences.',
    order: 1,
  },
  {
    id: 'prog-fsc-eng',
    title: 'FSc Pre-Engineering',
    code: 'FSC-ENG',
    duration: '2 Years (Intermediate)',
    eligibility: 'Matriculation (Science) — Sample criteria',
    description:
      'Sample Program: Comprehensive foundation in Mathematics, Physics, and Chemistry tailored for engineering universities and applied sciences.',
    order: 2,
  },
  {
    id: 'prog-ics',
    title: 'ICS (Intermediate in Computer Science)',
    code: 'ICS',
    duration: '2 Years (Intermediate)',
    eligibility: 'Matriculation (Science / General with Math) — Sample criteria',
    description:
      'Sample Program: Combines Computer Science and Mathematics with Physics, Statistics, or Economics for software and IT degree pathways.',
    order: 3,
  },
  {
    id: 'prog-icom',
    title: 'I.Com (Intermediate in Commerce)',
    code: 'I.COM',
    duration: '2 Years (Intermediate)',
    eligibility: 'Matriculation (Science or Arts) — Sample criteria',
    description:
      'Sample Program: Covers Principles of Accounting, Economics, Business Mathematics, and Commerce for banking, finance, and BBA tracks.',
    order: 4,
  },
  {
    id: 'prog-fa',
    title: 'FA (Faculty of Arts & Humanities)',
    code: 'FA',
    duration: '2 Years (Intermediate)',
    eligibility: 'Matriculation (Any Group) — Sample criteria',
    description:
      'Sample Program: Flexible humanities and social sciences combination supporting law, education, journalism, and civil service tracks.',
    order: 5,
  },
];

export const SAMPLE_FEES: FeeItem[] = [
  {
    id: 'fee-fsc-med',
    programTitle: 'FSc Pre-Medical (Sample)',
    admissionFee: 'PKR 10,000 (Sample)',
    tuitionFeePerMonth: 'PKR 6,500 / mo (Sample)',
    annualCharges: 'PKR 5,000 (Sample)',
    notes: 'Sample placeholder figures — merit scholarships available (Edit in Admin)',
    order: 1,
  },
  {
    id: 'fee-fsc-eng',
    programTitle: 'FSc Pre-Engineering (Sample)',
    admissionFee: 'PKR 10,000 (Sample)',
    tuitionFeePerMonth: 'PKR 6,500 / mo (Sample)',
    annualCharges: 'PKR 5,000 (Sample)',
    notes: 'Sample placeholder figures — includes lab access',
    order: 2,
  },
  {
    id: 'fee-ics',
    programTitle: 'ICS (Computer Science) (Sample)',
    admissionFee: 'PKR 10,000 (Sample)',
    tuitionFeePerMonth: 'PKR 6,200 / mo (Sample)',
    annualCharges: 'PKR 5,500 (Sample)',
    notes: 'Sample placeholder figures — includes computer lab access',
    order: 3,
  },
  {
    id: 'fee-icom',
    programTitle: 'I.Com (Commerce) (Sample)',
    admissionFee: 'PKR 8,500 (Sample)',
    tuitionFeePerMonth: 'PKR 5,500 / mo (Sample)',
    annualCharges: 'PKR 4,000 (Sample)',
    notes: 'Sample placeholder figures',
    order: 4,
  },
  {
    id: 'fee-fa',
    programTitle: 'FA (Humanities) (Sample)',
    admissionFee: 'PKR 8,000 (Sample)',
    tuitionFeePerMonth: 'PKR 5,000 / mo (Sample)',
    annualCharges: 'PKR 4,000 (Sample)',
    notes: 'Sample placeholder figures',
    order: 5,
  },
];

export const SAMPLE_NOTICES: Notice[] = [
  {
    id: 'notice-admissions-open',
    title: 'Sample Notice: Admissions Open for Intermediate Session',
    date: '2026-12-01',
    category: 'Admissions',
    summary: 'Prospective students for FSc, ICS, I.Com, and FA can now submit online admission inquiries.',
    content:
      'This is a sample announcement demonstrating the Notices & News board. Admissions for Part-I (FSc Pre-Medical, FSc Pre-Engineering, ICS, I.Com, and FA) are open for inquiry registration. Please complete the online Admission Form or contact the admission desk at +92 302 7246428.',
    isPinned: true,
  },
  {
    id: 'notice-orientation',
    title: 'Sample Notice: New Session Orientation & Timetable Briefing',
    date: '2026-11-24',
    category: 'Events',
    summary: 'Departmental orientation briefing for incoming first-year students and parents in the Main Auditorium.',
    content:
      'This is a sample event notice. Students and parents will receive an overview of class schedules, monthly testing cycles, laboratory safety guidelines, and attendance policies.',
    isPinned: false,
  },
  {
    id: 'notice-assessment',
    title: 'Sample Notice: Monthly Assessment Schedule Released',
    date: '2026-11-18',
    category: 'Examinations',
    summary: 'Preliminary monthly test schedule for Part-I and Part-II sections is now posted in Results & Date Sheets.',
    content:
      'This is a sample examination notice. Students are advised to review the posted date sheet in the Results & Date Sheets section and ensure full attendance throughout the assessment week.',
    isPinned: false,
  },
];

export const SAMPLE_RESULTS: AcademicRecord[] = [
  {
    id: 'rec-datesheet-1',
    title: 'Sample Date Sheet: Monthly Test Series (Part-I & Part-II)',
    type: 'Date Sheet',
    className: 'FSc / ICS / I.Com / FA',
    year: '2026 (Sample)',
    publishedDate: '2026-11-28',
    summary: 'Sample examination timetable covering morning and afternoon assessment shifts.',
    details:
      'Sample Schedule (Editable in Admin Panel):\n• Day 1 — English Compulsory (09:00 AM – 11:00 AM)\n• Day 2 — Physics / Accounting / Civics (09:00 AM – 11:00 AM)\n• Day 3 — Chemistry / Computer Science / Economics (09:00 AM – 11:00 AM)\n• Day 4 — Biology / Mathematics (09:00 AM – 11:00 AM)\n• Day 5 — Urdu / Islamiat (09:00 AM – 11:00 AM)',
    fileUrl: '',
  },
  {
    id: 'rec-result-1',
    title: 'Sample Result Summary: Pre-Board Internal Assessment',
    type: 'Result',
    className: 'Intermediate Part-II',
    year: '2026 (Sample)',
    publishedDate: '2026-11-15',
    summary: 'Sample internal assessment summary sheet for preview demonstration.',
    details:
      'Sample Placeholder Record: Replace this entry in the Admin Panel with official Board or College result gazette links, PDF URLs, or detailed class-wise merit tables.',
    fileUrl: '',
  },
  {
    id: 'rec-datesheet-2',
    title: 'Sample Practical Schedule: Science & ICS Labs',
    type: 'Date Sheet',
    className: 'FSc & ICS Part-II',
    year: '2026 (Sample)',
    publishedDate: '2026-11-10',
    summary: 'Sample group-wise laboratory practical examination timetable.',
    details:
      'Sample Lab Groups:\n• Group A (Roll Nos. 101–130): 08:30 AM – 11:00 AM\n• Group B (Roll Nos. 131–160): 11:30 AM – 02:00 PM\nNote: Students must bring completed practical notebooks.',
    fileUrl: '',
  },
];

export const SAMPLE_FACULTY: FacultyMember[] = [
  {
    id: 'fac-1',
    name: 'Sample Faculty Name 1',
    subject: 'Physics (Sample)',
    qualification: 'M.Phil Physics (Sample)',
    department: 'Department of Sciences',
    photoUrl: '',
    order: 1,
  },
  {
    id: 'fac-2',
    name: 'Sample Faculty Name 2',
    subject: 'Chemistry (Sample)',
    qualification: 'M.Sc / M.Phil Chemistry (Sample)',
    department: 'Department of Sciences',
    photoUrl: '',
    order: 2,
  },
  {
    id: 'fac-3',
    name: 'Sample Faculty Name 3',
    subject: 'Biology (Sample)',
    qualification: 'M.Phil Biological Sciences (Sample)',
    department: 'Department of Sciences',
    photoUrl: '',
    order: 3,
  },
  {
    id: 'fac-4',
    name: 'Sample Faculty Name 4',
    subject: 'Computer Science & ICS (Sample)',
    qualification: 'MS Computer Science (Sample)',
    department: 'Department of Computing',
    photoUrl: '',
    order: 4,
  },
  {
    id: 'fac-5',
    name: 'Sample Faculty Name 5',
    subject: 'Mathematics (Sample)',
    qualification: 'M.Phil Mathematics (Sample)',
    department: 'Department of Mathematics',
    photoUrl: '',
    order: 5,
  },
  {
    id: 'fac-6',
    name: 'Sample Faculty Name 6',
    subject: 'Commerce & Accounting (Sample)',
    qualification: 'M.Com / MBA Finance (Sample)',
    department: 'Department of Commerce',
    photoUrl: '',
    order: 6,
  },
];

export const SAMPLE_GALLERY: GalleryItem[] = [
  {
    id: 'gal-campus',
    title: 'Main Academic Building (Sample)',
    category: 'Campus',
    imageUrl: '/src/assets/images/campus_hero_1796227940589.jpg',
    caption: 'Sample preview photograph of the main campus facade and lawn courtyard.',
    resolution: 'Sample Asset',
  },
  {
    id: 'gal-science',
    title: 'Science & Chemistry Laboratory (Sample)',
    category: 'Laboratories',
    imageUrl: '/src/assets/images/science_lab_1796227940966.jpg',
    caption: 'Sample preview photograph of the science and microscopy laboratory.',
    resolution: 'Sample Asset',
  },
  {
    id: 'gal-ics',
    title: 'ICS Computing Laboratory (Sample)',
    category: 'Laboratories',
    imageUrl: '/src/assets/images/computer_lab_1796227941256.jpg',
    caption: 'Sample preview photograph of student computer workstations.',
    resolution: 'Sample Asset',
  },
  {
    id: 'gal-library',
    title: 'Central Reference Library (Sample)',
    category: 'Facilities',
    imageUrl: '/src/assets/images/college_library_1796227942355.jpg',
    caption: 'Sample preview photograph of the quiet reading hall and book stacks.',
    resolution: 'Sample Asset',
  },
  {
    id: 'gal-auditorium',
    title: 'Academic Seminar Auditorium (Sample)',
    category: 'Events',
    imageUrl: '/src/assets/images/campus_auditorium_1796227941776.jpg',
    caption: 'Sample preview photograph of the tiered seminar and orientation hall.',
    resolution: 'Sample Asset',
  },
];
