export type TaskType = 'Individu' | 'Kelompok' | 'Project';
export type TaskStatus = 'Aktif' | 'Terlambat' | 'Selesai';

export interface FileAttachment {
  name: string;
  data: string; // Base64
  type: string;
}

export interface Task {
  id: string;
  subject: string;
  title: string;
  type: TaskType;
  deadline: string; // YYYY-MM-DD
  isCompleted: boolean;
  file?: FileAttachment;
  description?: string;
  driveLink?: string;
}

export interface ScheduleItem {
  id: string;
  day: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  subject: string;
  lecturer: string;
  room: string;
}

export const SUBJECTS = [
  'Manajemen Perbankan',
  'Manajemen Investasi dan Portofolio',
  'Praktikum Kewirausahaan',
  'Pemasaran Strategik',
  'Manajemen Strategi',
  'Pancasila',
  'Manajemen Koperasi & UMKM'
];

export const INITIAL_SCHEDULE: ScheduleItem[] = [
  { id: '1', day: 'Senin', startTime: '11:00', endTime: '12:30', subject: 'Manajemen Perbankan', lecturer: 'Via Lailatur Rizki, S.E., M.M.', room: 'Ruang M.1.1' },
  { id: '2', day: 'Senin', startTime: '12:30', endTime: '14:00', subject: 'Manajemen Investasi dan Portofolio', lecturer: 'Dr. Emmy Ermawati, S.E., M.M.', room: 'Ruang M.1.1' },
  { id: '3', day: 'Selasa', startTime: '11:00', endTime: '12:30', subject: 'Praktikum Kewirausahaan', lecturer: 'Dr. Retno Cahyaningati, S.E., M.Akun.', room: 'Ruang M.1.1' },
  { id: '4', day: 'Selasa', startTime: '12:30', endTime: '14:00', subject: 'Pemasaran Strategik', lecturer: 'Dr. Tri Palupi Robustin, S.E., M.M.', room: 'Ruang M.1.1' },
  { id: '5', day: 'Rabu', startTime: '11:00', endTime: '12:30', subject: 'Manajemen Strategi', lecturer: 'Novy Fitria, S.Psi., M.Psi., M.M.', room: 'Ruang M.1.1' },
  { id: '6', day: 'Rabu', startTime: '12:30', endTime: '14:00', subject: 'Pancasila', lecturer: 'Marsuhin, S.E., M.M.', room: 'Ruang M.1.1' },
  { id: '7', day: 'Kamis', startTime: '09:30', endTime: '11:00', subject: 'Manajemen Koperasi & UMKM', lecturer: 'Dr. Fauzan Muttaqien, S.E., M.M.', room: 'Ruang M.1.1' },
];

export const DAYS_ORDER = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
