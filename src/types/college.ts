export interface FacilityItem {
  title: string;
  description: string;
}

export interface CollegeSettings {
  collegeName: string;
  tagline: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  workingHours: string;
  mapEmbedUrl: string;
  mapLinkUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  statsStudents: string;
  statsTeachers: string;
  statsPrograms: string;
  statsYears: string;
  aboutIntro: string;
  mission: string;
  vision: string;
  facilities: FacilityItem[];
  principalName: string;
  principalTitle: string;
  principalPhotoUrl: string;
  principalMessage: string;
  heroImageUrl: string;
  heroImagePublicId?: string;
  heroImageStoragePath?: string;
  admissionSteps: string[];
  requiredDocuments: string[];
}

export type NoticeCategory = 'General' | 'Admissions' | 'Examinations' | 'Events';

export interface Notice {
  id: string;
  title: string;
  date: string;
  category: NoticeCategory;
  summary: string;
  content: string;
  isPinned: boolean;
}

export interface Program {
  id: string;
  title: string;
  code: string;
  duration: string;
  eligibility: string;
  description: string;
  order: number;
}

export interface FeeItem {
  id: string;
  programTitle: string;
  admissionFee: string;
  tuitionFeePerMonth: string;
  annualCharges: string;
  notes: string;
  order: number;
}

export interface FacultyMember {
  id: string;
  name: string;
  subject: string;
  qualification: string;
  department: string;
  photoUrl: string;
  photoPublicId?: string;
  order: number;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  imagePublicId?: string;
  caption: string;
  resolution?: string;
}

export type AcademicRecordType = 'Result' | 'Date Sheet';

export interface AcademicRecord {
  id: string;
  title: string;
  type: AcademicRecordType;
  className: string;
  year: string;
  publishedDate: string;
  summary: string;
  details: string;
  fileUrl: string;
}

export type InquiryType = 'admission' | 'contact';
export type InquiryStatus = 'unread' | 'read';

export interface Inquiry {
  id: string;
  type: InquiryType;
  studentName: string;
  fatherName: string;
  phone: string;
  email: string;
  program: string;
  previousMarks: string;
  message: string;
  status: InquiryStatus;
  createdAtIso: string;
}

export const FIELD_LIMITS = {
  collegeName: 150,
  tagline: 240,
  phone: 40,
  email: 120,
  address: 300,
  workingHours: 150,
  url: 1000,
  socialUrl: 300,
  stat: 30,
  aboutIntro: 3000,
  missionVision: 1500,
  principalMessage: 3000,
  noticeTitle: 200,
  noticeSummary: 400,
  noticeContent: 4000,
  programTitle: 120,
  programDescription: 1000,
  feeField: 50,
  notes: 300,
  inquiryName: 120,
  inquiryMessage: 2000,
} as const;

export const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
