const { contextBridge, ipcRenderer } = require('electron');

// Exposer l'API de manière sécurisée au processus de rendu
contextBridge.exposeInMainWorld('electronAPI', {
  // Méthodes de base de données
  invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
  
  // Méthodes spécifiques pour les années scolaires
  createSchoolYear: (yearData) => ipcRenderer.invoke('create-school-year', yearData),
  getSchoolYears: () => ipcRenderer.invoke('get-school-years'),
  
  // Méthodes spécifiques pour les classes
  createClass: (classData) => ipcRenderer.invoke('create-class', classData),
  getClasses: (schoolYearId) => ipcRenderer.invoke('get-classes', schoolYearId),
  
  // Méthodes spécifiques pour les élèves
  createStudent: (studentData) => ipcRenderer.invoke('create-student', studentData),
  getStudents: (classId) => ipcRenderer.invoke('get-students', classId),
  
  // Méthodes spécifiques pour les paiements
  createPayment: (paymentData) => ipcRenderer.invoke('create-payment', paymentData),
  getPayments: (studentId) => ipcRenderer.invoke('get-payments', studentId),
  
  // Méthodes spécifiques pour les transferts
  transferStudent: (transferData) => ipcRenderer.invoke('transfer-student', transferData),
  transferClass: (transferData) => ipcRenderer.invoke('transfer-class', transferData),
  
  // Méthodes spécifiques pour les statistiques
  getDashboardStats: (schoolYearId) => ipcRenderer.invoke('get-dashboard-stats', schoolYearId),
  
  // Méthodes pour les emplois du temps
  createSchedule: (scheduleData) => ipcRenderer.invoke('create-schedule', scheduleData),
  getSchedules: (schoolYearId) => ipcRenderer.invoke('get-schedules', schoolYearId),
  updateSchedule: (scheduleId, scheduleData) => ipcRenderer.invoke('update-schedule', { scheduleId, scheduleData }),
  deleteSchedule: (scheduleId) => ipcRenderer.invoke('delete-schedule', scheduleId),
  
  // Méthodes pour les bulletins
  createReportCard: (reportCardData) => ipcRenderer.invoke('create-report-card', reportCardData),
  getReportCards: (schoolYearId, semester) => ipcRenderer.invoke('get-report-cards', { schoolYearId, semester }),
  updateReportCard: (reportCardId, reportCardData) => ipcRenderer.invoke('update-report-card', { reportCardId, reportCardData }),
  publishReportCard: (reportCardId) => ipcRenderer.invoke('publish-report-card', reportCardId),
  
  // Méthodes génériques
  query: (sql, params) => ipcRenderer.invoke('db-query', sql, params),
  transaction: (queries) => ipcRenderer.invoke('db-transaction', queries)
});
