import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Clock, BookOpen, User, MapPin, Edit2, CheckCircle2, Circle, Trash2, Plus, X, 
  Moon, Sun, RotateCcw, AlertCircle, Calendar, ChevronRight, Filter, CheckCircle,
  Download, FileText, LayoutGrid, List, Search, ArrowUpDown, MoreVertical, Paperclip,
  ExternalLink, Info, FileStack, Link2, AlignLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ScheduleItem, Task, TaskType, TaskStatus, SUBJECTS, INITIAL_SCHEDULE, DAYS_ORDER 
} from './types';

export default function App() {
  // --- State ---
  const [activeTab, setActiveTab] = useState<'Jadwal' | 'Tugas'>('Jadwal');
  const [schedule, setSchedule] = useState<ScheduleItem[]>(() => {
    const saved = localStorage.getItem('jadwal_kuliah');
    return saved ? JSON.parse(saved) : INITIAL_SCHEDULE;
  });
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem('tugas_kuliah_v2');
    return saved ? JSON.parse(saved) : [];
  });
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('dark_mode') === 'true');
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Schedule States
  const [editingTimeId, setEditingTimeId] = useState<string | null>(null);
  
  // Task States
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [selectedDetailTask, setSelectedDetailTask] = useState<Task | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskForm, setTaskForm] = useState<Partial<Task>>({
    subject: SUBJECTS[0],
    type: 'Individu',
    deadline: new Date().toISOString().split('T')[0],
    title: '',
    isCompleted: false,
    description: '',
    driveLink: ''
  });
  const [taskFilters, setTaskFilters] = useState({
    subject: 'Semua',
    type: 'Semua',
    status: 'Semua',
    search: ''
  });
  const [taskSort, setTaskSort] = useState<'Near' | 'Far'>('Near');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Effects ---
  useEffect(() => {
    localStorage.setItem('jadwal_kuliah', JSON.stringify(schedule));
    localStorage.setItem('tugas_kuliah_v2', JSON.stringify(tasks));
    localStorage.setItem('dark_mode', darkMode.toString());
    document.documentElement.classList.toggle('dark', darkMode);
  }, [schedule, tasks, darkMode]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // --- Helpers ---
  const getDayName = (date: Date) => ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][date.getDay()];
  const timeToMinutes = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  
  const isCurrentClass = (item: ScheduleItem) => {
    if (item.day !== getDayName(currentTime)) return false;
    const cur = currentTime.getHours() * 60 + currentTime.getMinutes();
    return cur >= timeToMinutes(item.startTime) && cur < timeToMinutes(item.endTime);
  };

  const getTaskStatus = (task: Task): TaskStatus => {
    if (task.isCompleted) return 'Selesai';
    const deadline = new Date(task.deadline);
    deadline.setHours(23, 59, 59, 999);
    return deadline < currentTime ? 'Terlambat' : 'Aktif';
  };

  const isValidUrl = (url: string) => {
    if (!url) return true;
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const filteredTasks = useMemo(() => {
    return tasks
      .filter(t => {
        const matchesSubject = taskFilters.subject === 'Semua' || t.subject === taskFilters.subject;
        const matchesType = taskFilters.type === 'Semua' || t.type === taskFilters.type;
        const matchesStatus = taskFilters.status === 'Semua' || getTaskStatus(t) === taskFilters.status;
        const matchesSearch = t.title.toLowerCase().includes(taskFilters.search.toLowerCase());
        return matchesSubject && matchesType && matchesStatus && matchesSearch;
      })
      .sort((a, b) => {
        const da = new Date(a.deadline).getTime();
        const db = new Date(b.deadline).getTime();
        return taskSort === 'Near' ? da - db : db - da;
      });
  }, [tasks, taskFilters, taskSort, currentTime]);

  const globalProgress = useMemo(() => {
    if (tasks.length === 0) return 0;
    return Math.round((tasks.filter(t => t.isCompleted).length / tasks.length) * 100);
  }, [tasks]);

  // --- Actions ---
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') return alert('Hanya file PDF yang diperbolehkan');
    if (file.size > 5 * 1024 * 1024) return alert('Maksimal ukuran file 5MB');

    const reader = new FileReader();
    reader.onload = () => {
      setTaskForm(prev => ({
        ...prev,
        file: { name: file.name, type: file.type, data: reader.result as string }
      }));
    };
    reader.readAsDataURL(file);
  };

  const saveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title) return alert('Judul tugas wajib diisi');
    if (taskForm.driveLink && !isValidUrl(taskForm.driveLink)) {
      return alert('Link Google Drive harus berupa URL yang valid (contoh: https://...)');
    }
    
    if (editingTaskId) {
      setTasks(prev => prev.map(t => t.id === editingTaskId ? { ...t, ...taskForm } as Task : t));
    } else {
      setTasks(prev => [...prev, { ...taskForm, id: crypto.randomUUID() } as Task]);
    }
    closeTaskModal();
  };

  const closeTaskModal = () => {
    setIsTaskModalOpen(false);
    setEditingTaskId(null);
    setTaskForm({ 
      subject: SUBJECTS[0], 
      type: 'Individu', 
      deadline: new Date().toISOString().split('T')[0], 
      title: '', 
      isCompleted: false,
      description: '',
      driveLink: ''
    });
  };

  const openEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setTaskForm(task);
    setIsTaskModalOpen(true);
  };

  const resetAllData = () => {
    if (confirm('Hapus semua data tugas dan reset jadwal?')) {
      setTasks([]);
      setSchedule(INITIAL_SCHEDULE);
      localStorage.removeItem('tugas_kuliah_v2');
      localStorage.removeItem('jadwal_kuliah');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300">
      <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-500/20">
              <Calendar className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">SHIDO Note</h1>
              <p className="text-sm text-slate-500 font-medium">{getDayName(currentTime)}, {currentTime.toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl">
            <button onClick={() => setActiveTab('Jadwal')} className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'Jadwal' ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-slate-500'}`}>Jadwal</button>
            <button onClick={() => setActiveTab('Tugas')} className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'Tugas' ? 'bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400' : 'text-slate-500'}`}>Tugas</button>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={() => setDarkMode(!darkMode)} className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 transition-colors">
              {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-indigo-600" />}
            </button>
            <button onClick={resetAllData} className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-900/20 text-rose-600 hover:bg-rose-100 transition-colors" title="Reset Data">
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </header>

        {activeTab === 'Jadwal' ? (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Schedule Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-indigo-100 dark:bg-indigo-900/30 rounded-2xl"><Clock className="w-6 h-6 text-indigo-600" /></div>
                <div><p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Waktu</p><p className="text-2xl font-mono font-bold">{currentTime.toLocaleTimeString('id-ID', { hour12: false })}</p></div>
              </div>
              <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-2xl"><BookOpen className="w-6 h-6 text-emerald-600" /></div>
                <div><p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Status</p><p className="text-lg font-bold">{schedule.find(isCurrentClass)?.subject || 'Tidak ada kelas'}</p></div>
              </div>
              <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
                <div className="p-3 bg-amber-100 dark:bg-amber-900/30 rounded-2xl"><CheckCircle className="w-6 h-6 text-amber-600" /></div>
                <div><p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tugas Aktif</p><p className="text-2xl font-bold">{tasks.filter(t => !t.isCompleted).length}</p></div>
              </div>
            </div>

            {/* Schedule Table */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase">Hari</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase">Jam</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase">Mata Kuliah</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase">Dosen</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase">Ruang</th>
                      <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {schedule.map(item => {
                      const active = isCurrentClass(item);
                      return (
                        <tr key={item.id} className={`transition-colors ${active ? 'bg-indigo-50/50 dark:bg-indigo-900/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'}`}>
                          <td className="px-6 py-4"><span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-full text-xs font-bold">{item.day}</span></td>
                          <td className="px-6 py-4">
                            {editingTimeId === item.id ? (
                              <div className="flex items-center gap-2">
                                <input type="time" defaultValue={item.startTime} id={`s-${item.id}`} className="bg-white dark:bg-slate-800 border rounded px-2 py-1 text-xs" />
                                <input type="time" defaultValue={item.endTime} id={`e-${item.id}`} className="bg-white dark:bg-slate-800 border rounded px-2 py-1 text-xs" />
                                <button onClick={() => {
                                  const s = (document.getElementById(`s-${item.id}`) as HTMLInputElement).value;
                                  const e = (document.getElementById(`e-${item.id}`) as HTMLInputElement).value;
                                  setSchedule(prev => prev.map(x => x.id === item.id ? { ...x, startTime: s, endTime: e } : x));
                                  setEditingTimeId(null);
                                }} className="text-emerald-600"><CheckCircle2 className="w-4 h-4" /></button>
                              </div>
                            ) : (
                              <span className="font-mono text-sm font-bold">{item.startTime} - {item.endTime}</span>
                            )}
                          </td>
                          <td className="px-6 py-4 font-bold">{item.subject} {active && <span className="ml-2 inline-block w-2 h-2 bg-indigo-500 rounded-full animate-pulse" />}</td>
                          <td className="px-6 py-4 text-sm text-slate-500">{item.lecturer}</td>
                          <td className="px-6 py-4 text-sm text-slate-500">{item.room}</td>
                          <td className="px-6 py-4 text-center">
                            <button onClick={() => setEditingTimeId(item.id)} className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"><Edit2 className="w-4 h-4" /></button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Task Controls */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
              <div className="w-full md:w-auto space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-xl font-bold">Daftar Tugas</h2>
                  <span className="text-sm font-bold text-indigo-600">{globalProgress}% Selesai</span>
                </div>
                <div className="h-3 w-full md:w-64 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${globalProgress}%` }} className="h-full bg-indigo-600" />
                </div>
              </div>
              
              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <div className="relative flex-1 md:flex-none">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="text" placeholder="Cari tugas..." value={taskFilters.search} onChange={e => setTaskFilters(p => ({ ...p, search: e.target.value }))} className="pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm w-full outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
                <button onClick={() => setIsTaskModalOpen(true)} className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition-all active:scale-95">
                  <Plus className="w-5 h-5" /> Tambah Tugas
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Mata Kuliah</label>
                <select value={taskFilters.subject} onChange={e => setTaskFilters(p => ({ ...p, subject: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-xs font-bold p-2.5 outline-none">
                  <option value="Semua">Semua Matkul</option>
                  {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Jenis</label>
                <select value={taskFilters.type} onChange={e => setTaskFilters(p => ({ ...p, type: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-xs font-bold p-2.5 outline-none">
                  <option value="Semua">Semua Jenis</option>
                  <option value="Individu">Individu</option>
                  <option value="Kelompok">Kelompok</option>
                  <option value="Project">Project</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Status</label>
                <select value={taskFilters.status} onChange={e => setTaskFilters(p => ({ ...p, status: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-xs font-bold p-2.5 outline-none">
                  <option value="Semua">Semua Status</option>
                  <option value="Aktif">Aktif</option>
                  <option value="Terlambat">Terlambat</option>
                  <option value="Selesai">Selesai</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Urutan</label>
                <button onClick={() => setTaskSort(p => p === 'Near' ? 'Far' : 'Near')} className="w-full flex items-center justify-between bg-slate-50 dark:bg-slate-800 rounded-xl text-xs font-bold p-2.5">
                  <span>{taskSort === 'Near' ? 'Terdekat' : 'Terlama'}</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Task List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence mode="popLayout">
                {filteredTasks.map(task => {
                  const status = getTaskStatus(task);
                  return (
                    <motion.div layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} key={task.id} className={`group relative bg-white dark:bg-slate-900 p-6 rounded-3xl border transition-all ${task.isCompleted ? 'border-emerald-200 dark:border-emerald-900/30' : 'border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:-translate-y-1'}`}>
                      <div className="flex justify-between items-start mb-4">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${status === 'Selesai' ? 'bg-emerald-100 text-emerald-700' : status === 'Terlambat' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'}`}>{status}</span>
                        <div className="flex items-center gap-1">
                          <button onClick={() => openEditTask(task)} className="p-2 text-slate-400 hover:text-indigo-600 transition-colors"><Edit2 className="w-4 h-4" /></button>
                          <button onClick={() => setTasks(p => p.filter(x => x.id !== task.id))} className="p-2 text-slate-400 hover:text-rose-600 transition-colors"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                      
                      <h3 className={`text-lg font-bold mb-1 ${task.isCompleted ? 'line-through text-slate-400' : ''}`}>{task.title}</h3>
                      <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 mb-4">{task.subject}</p>
                      
                      <div className="flex items-center gap-2 mb-4">
                        {task.file && <div className="p-1 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded" title="Memiliki Lampiran PDF"><FileText className="w-3 h-3" /></div>}
                        {task.driveLink && <div className="p-1 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded" title="Memiliki Link Drive"><Link2 className="w-3 h-3" /></div>}
                        {task.description && <div className="p-1 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded" title="Memiliki Deskripsi"><AlignLeft className="w-3 h-3" /></div>}
                      </div>

                      <div className="space-y-3 mb-6">
                        <div className="flex items-center gap-2 text-xs text-slate-500"><LayoutGrid className="w-3.5 h-3.5" /> <span>{task.type}</span></div>
                        <div className="flex items-center gap-2 text-xs text-slate-500"><Clock className="w-3.5 h-3.5" /> <span>Deadline: {new Date(task.deadline).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
                      </div>

                      <div className="flex gap-2 mb-3">
                        <button onClick={() => setSelectedDetailTask(task)} className="flex-1 py-2 rounded-xl font-bold text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 hover:bg-slate-200 transition-all flex items-center justify-center gap-2">
                          <Info className="w-3.5 h-3.5" /> Detail
                        </button>
                        {task.driveLink && (
                          <a href={task.driveLink} target="_blank" rel="noopener noreferrer" className="flex-1 py-2 rounded-xl font-bold text-xs bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 transition-all flex items-center justify-center gap-2">
                            <ExternalLink className="w-3.5 h-3.5" /> Buka Link
                          </a>
                        )}
                      </div>

                      <button onClick={() => setTasks(p => p.map(x => x.id === task.id ? { ...x, isCompleted: !x.isCompleted } : x))} className={`w-full py-3 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${task.isCompleted ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 hover:bg-indigo-600 hover:text-white'}`}>
                        {task.isCompleted ? <><CheckCircle2 className="w-4 h-4" /> Selesai</> : <><Circle className="w-4 h-4" /> Tandai Selesai</>}
                      </button>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Task Modal */}
        <AnimatePresence>
          {isTaskModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
              <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <form onSubmit={saveTask} className="flex flex-col overflow-hidden">
                  <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center shrink-0">
                    <h2 className="text-xl font-bold">{editingTaskId ? 'Edit Tugas' : 'Tambah Tugas Baru'}</h2>
                    <button type="button" onClick={closeTaskModal} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"><X className="w-5 h-5" /></button>
                  </div>
                  
                  <div className="p-6 space-y-5 overflow-y-auto flex-1">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-400 uppercase ml-1">Mata Kuliah</label>
                      <select required value={taskForm.subject} onChange={e => setTaskForm(p => ({ ...p, subject: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl p-3 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500">
                        {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-400 uppercase ml-1">Judul Tugas</label>
                      <input required type="text" placeholder="Masukkan judul tugas..." value={taskForm.title} onChange={e => setTaskForm(p => ({ ...p, title: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl p-3 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Jenis</label>
                        <select value={taskForm.type} onChange={e => setTaskForm(p => ({ ...p, type: e.target.value as TaskType }))} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl p-3 text-sm font-bold outline-none">
                          <option value="Individu">Individu</option>
                          <option value="Kelompok">Kelompok</option>
                          <option value="Project">Project</option>
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-400 uppercase ml-1">Deadline</label>
                        <input required type="date" value={taskForm.deadline} onChange={e => setTaskForm(p => ({ ...p, deadline: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl p-3 text-sm font-bold outline-none" />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-400 uppercase ml-1">Link Google Drive (Opsional)</label>
                      <input type="url" placeholder="https://drive.google.com/..." value={taskForm.driveLink} onChange={e => setTaskForm(p => ({ ...p, driveLink: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl p-3 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-400 uppercase ml-1">Deskripsi Tugas (Opsional)</label>
                      <textarea placeholder="Masukkan detail tugas di sini..." value={taskForm.description} onChange={e => setTaskForm(p => ({ ...p, description: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl p-3 text-sm font-bold outline-none focus:ring-2 focus:ring-indigo-500 min-h-[120px] resize-none" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-400 uppercase ml-1">Lampiran (PDF, Max 5MB)</label>
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => fileInputRef.current?.click()} className="flex-1 flex items-center justify-center gap-2 p-3 bg-slate-50 dark:bg-slate-800 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-bold text-slate-500 hover:border-indigo-500 hover:text-indigo-600 transition-all">
                          <Paperclip className="w-4 h-4" /> {taskForm.file ? taskForm.file.name : 'Pilih File'}
                        </button>
                        {taskForm.file && <button type="button" onClick={() => setTaskForm(p => ({ ...p, file: undefined }))} className="p-3 bg-rose-50 text-rose-600 rounded-2xl hover:bg-rose-100 transition-colors"><Trash2 className="w-4 h-4" /></button>}
                      </div>
                      <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".pdf" className="hidden" />
                    </div>
                  </div>

                  <div className="p-6 bg-slate-50 dark:bg-slate-800/50 flex gap-3 shrink-0">
                    <button type="button" onClick={closeTaskModal} className="flex-1 py-3 rounded-2xl font-bold text-sm text-slate-500 hover:bg-slate-200 transition-colors">Batal</button>
                    <button type="submit" className="flex-1 py-3 bg-indigo-600 text-white rounded-2xl font-bold text-sm shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition-all">Simpan Tugas</button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Detail Modal */}
        <AnimatePresence>
          {selectedDetailTask && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
              <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-600 rounded-xl"><Info className="w-5 h-5 text-white" /></div>
                    <h2 className="text-xl font-bold">Detail Tugas</h2>
                  </div>
                  <button onClick={() => setSelectedDetailTask(null)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"><X className="w-6 h-6" /></button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-8 space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <section>
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Mata Kuliah</h4>
                        <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{selectedDetailTask.subject}</p>
                      </section>
                      <section>
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Judul Tugas</h4>
                        <p className="text-xl font-bold">{selectedDetailTask.title}</p>
                      </section>
                      <div className="grid grid-cols-2 gap-4">
                        <section>
                          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Jenis</h4>
                          <p className="font-bold">{selectedDetailTask.type}</p>
                        </section>
                        <section>
                          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Deadline</h4>
                          <p className="font-bold text-rose-600 dark:text-rose-400">{new Date(selectedDetailTask.deadline).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                        </section>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <section>
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Status</h4>
                        <span className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${getTaskStatus(selectedDetailTask) === 'Selesai' ? 'bg-emerald-100 text-emerald-700' : getTaskStatus(selectedDetailTask) === 'Terlambat' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'}`}>
                          {getTaskStatus(selectedDetailTask)}
                        </span>
                      </section>
                      
                      {selectedDetailTask.driveLink && (
                        <section>
                          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Link Google Drive</h4>
                          <a href={selectedDetailTask.driveLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-emerald-500/20 hover:bg-emerald-700 transition-all">
                            <ExternalLink className="w-4 h-4" /> Buka Link Drive
                          </a>
                        </section>
                      )}

                      {selectedDetailTask.file && (
                        <section>
                          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Lampiran PDF</h4>
                          <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
                            <div className="flex items-center gap-3 truncate">
                              <FileText className="w-5 h-5 text-indigo-500" />
                              <span className="text-xs font-bold truncate">{selectedDetailTask.file.name}</span>
                            </div>
                            <a href={selectedDetailTask.file.data} download={selectedDetailTask.file.name} className="p-2 text-indigo-600 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition-colors">
                              <Download className="w-5 h-5" />
                            </a>
                          </div>
                        </section>
                      )}
                    </div>
                  </div>

                  <section className="pt-6 border-t border-slate-100 dark:border-slate-800">
                    <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <AlignLeft className="w-3 h-3" /> Deskripsi Tugas
                    </h4>
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl border border-slate-100 dark:border-slate-800">
                      {selectedDetailTask.description ? (
                        <p className="text-sm leading-relaxed whitespace-pre-wrap text-slate-600 dark:text-slate-300">
                          {selectedDetailTask.description}
                        </p>
                      ) : (
                        <p className="text-sm italic text-slate-400">Tidak ada deskripsi.</p>
                      )}
                    </div>
                  </section>
                </div>

                <div className="p-6 bg-slate-50 dark:bg-slate-800/50 flex justify-end">
                  <button onClick={() => setSelectedDetailTask(null)} className="px-8 py-3 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-2xl font-bold text-sm hover:bg-slate-100 transition-colors">Tutup</button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
