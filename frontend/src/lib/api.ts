import axios, { AxiosInstance, AxiosError } from 'axios';
import type {
  AuthTokens,
  Case,
  CaseListResponse,
  Evidence,
  AutopsyReport,
  DashboardStats,
  RiskScore,
  Anomaly,
  TimelineEvent,
  ChatResponse,
  TimeOfDeathRequest,
  TimeOfDeathResponse,
  Report,
  Note,
} from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

class APIClient {
  public client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        const token = this.getAccessToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        if (error.response?.status === 401) {
          this.clearTokens();
          if (typeof window !== 'undefined') {
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }
    );
  }

  private getAccessToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('access_token');
  }

  private getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('refresh_token');
  }

  private setTokens(tokens: AuthTokens): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('access_token', tokens.access_token);
    localStorage.setItem('refresh_token', tokens.refresh_token);
    localStorage.setItem('user', JSON.stringify(tokens.user));
  }

  clearTokens(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
  }

  // Auth
  async register(data: {
    username: string;
    email: string;
    full_name: string;
    password: string;
    role?: string;
    department?: string;
    badge_number?: string;
  }) {
    const response = await this.client.post('/auth/register', data);
    return response.data;
  }

  async login(username: string, password: string): Promise<AuthTokens> {
    const response = await this.client.post<AuthTokens>('/auth/login', { username, password });
    this.setTokens(response.data);
    return response.data;
  }

  async logout(): Promise<void> {
    try {
      await this.client.post('/auth/logout');
    } finally {
      this.clearTokens();
    }
  }

  async getCurrentUser() {
    const response = await this.client.get('/auth/me');
    return response.data;
  }

  // Dashboard
  async getDashboardStats(): Promise<DashboardStats> {
    const response = await this.client.get<DashboardStats>('/cases/dashboard/stats');
    return response.data;
  }

  // Cases
  async listCases(params?: {
    page?: number;
    page_size?: number;
    search?: string;
    status?: string;
    priority?: string;
    assigned_to?: string;
  }): Promise<CaseListResponse> {
    const response = await this.client.get<CaseListResponse>('/cases', { params });
    return response.data;
  }

  async getCase(id: string): Promise<Case> {
    const response = await this.client.get<Case>(`/cases/${id}`);
    return response.data;
  }

  async createCase(data: Partial<Case>): Promise<Case> {
    const response = await this.client.post<Case>('/cases', data);
    return response.data;
  }

  async updateCase(id: string, data: Partial<Case>): Promise<Case> {
    const response = await this.client.put<Case>(`/cases/${id}`, data);
    return response.data;
  }

  async deleteCase(id: string): Promise<void> {
    await this.client.delete(`/cases/${id}`);
  }

  // Notes
  async getNotes(caseId: string) {
    const response = await this.client.get(`/notes/case/${caseId}`);
    return response.data as Note[];
  }

  async createNote(caseId: string, content: string, title?: string) {
    const response = await this.client.post(`/notes/case/${caseId}`, { content, title });
    return response.data as Note;
  }

  async updateNote(noteId: string, content: string, title?: string) {
    const response = await this.client.put(`/notes/${noteId}`, { content, title });
    return response.data as Note;
  }

  async deleteNote(noteId: string) {
    await this.client.delete(`/notes/${noteId}`);
  }

  async submitCase(id: string): Promise<Case> {
    const response = await this.client.post<Case>(`/cases/${id}/submit`);
    return response.data;
  }

  async approveCase(id: string): Promise<Case> {
    const response = await this.client.post<Case>(`/cases/${id}/approve`);
    return response.data;
  }

  async rejectCase(id: string, rejectionReason: string): Promise<Case> {
    const response = await this.client.post<Case>(`/cases/${id}/reject`, { rejection_reason: rejectionReason });
    return response.data;
  }

  // Evidence
  async listEvidence(caseId: string, params?: { page?: number; page_size?: number; evidence_type?: string; search?: string }) {
    const response = await this.client.get(`/evidence/case/${caseId}`, { params });
    return response.data;
  }

  async uploadEvidence(
    caseId: string,
    file: File,
    title: string,
    description?: string,
    tags?: string[]
  ): Promise<Evidence> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title);
    if (description) formData.append('description', description);
    formData.append('tags', JSON.stringify(tags || []));

    const response = await this.client.post<Evidence>(`/evidence/case/${caseId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async deleteEvidence(id: string): Promise<void> {
    await this.client.delete(`/evidence/${id}`);
  }

  // Autopsy
  async uploadAutopsyReport(caseId: string, file?: File, textContent?: string): Promise<AutopsyReport> {
    const formData = new FormData();
    if (file) formData.append('file', file);
    if (textContent) formData.append('text_content', textContent);

    const response = await this.client.post<AutopsyReport>(`/autopsy/case/${caseId}/upload`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  }

  async listAutopsyReports(caseId: string) {
    const response = await this.client.get(`/autopsy/case/${caseId}`);
    return response.data;
  }

  async getAutopsyReport(id: string): Promise<AutopsyReport> {
    const response = await this.client.get<AutopsyReport>(`/autopsy/${id}`);
    return response.data;
  }

  async estimateTimeOfDeath(data: TimeOfDeathRequest): Promise<TimeOfDeathResponse> {
    const response = await this.client.post<TimeOfDeathResponse>('/autopsy/time-of-death', data);
    return response.data;
  }

  // Timeline
  async getTimelineEvents(caseId: string, eventType?: string) {
    const response = await this.client.get(`/timeline/case/${caseId}/events`, {
      params: { event_type: eventType },
    });
    return response.data;
  }

  async createTimelineEvent(caseId: string, data: Partial<TimelineEvent>): Promise<TimelineEvent> {
    const response = await this.client.post<TimelineEvent>(`/timeline/case/${caseId}/events`, data);
    return response.data;
  }

  // Anomalies
  async detectAnomalies(caseId: string) {
    const response = await this.client.post(`/anomalies/case/${caseId}/detect`);
    return response.data;
  }

  async getAnomalies(caseId: string): Promise<{ anomalies: Anomaly[]; total: number }> {
    const response = await this.client.get(`/anomalies/case/${caseId}`);
    return response.data;
  }

  async resolveAnomaly(anomalyId: string, resolutionNotes: string): Promise<Anomaly> {
    const response = await this.client.put<Anomaly>(`/anomalies/${anomalyId}/resolve`, {
      resolution_notes: resolutionNotes,
    });
    return response.data;
  }

  // Risk
  async calculateRiskScore(caseId: string): Promise<RiskScore> {
    const response = await this.client.post<RiskScore>(`/risk/case/${caseId}/calculate`);
    return response.data;
  }

  async getRiskScore(caseId: string): Promise<RiskScore> {
    const response = await this.client.get<RiskScore>(`/risk/case/${caseId}`);
    return response.data;
  }

  // Chat
  async sendChatMessage(caseId: string, message: string, sessionId?: string): Promise<ChatResponse> {
    const response = await this.client.post<ChatResponse>(`/chat/case/${caseId}`, {
      message,
      session_id: sessionId,
    });
    return response.data;
  }

  async getChatHistory(caseId: string, sessionId: string) {
    const response = await this.client.get(`/chat/case/${caseId}/history`, {
      params: { session_id: sessionId },
    });
    return response.data;
  }

  // Reports
  async generateReport(caseId: string): Promise<void> {
    await this.client.post(`/reports/case/${caseId}/generate-sync`);
  }

  async listReports(caseId: string): Promise<{ reports: Report[]; total: number }> {
    const response = await this.client.get(`/reports/case/${caseId}`);
    return response.data;
  }

  downloadReport(reportId: string): string {
    return `${API_BASE_URL}/reports/${reportId}/download`;
  }

  downloadEvidence(evidenceId: string): string {
    return `${API_BASE_URL}/evidence/${evidenceId}/download`;
  }

  // Admin
  async listUsers(params?: { page?: number; page_size?: number; search?: string; role?: string }) {
    const response = await this.client.get('/admin/users', { params });
    return response.data;
  }

  async updateUser(userId: string, data: Record<string, unknown>) {
    const response = await this.client.put(`/admin/users/${userId}`, data);
    return response.data;
  }

  async getAuditLogs(params?: {
    page?: number;
    page_size?: number;
    user_id?: string;
    action?: string;
    resource_type?: string;
  }) {
    const response = await this.client.get('/admin/audit-logs', { params });
    return response.data;
  }

  async getAdminStats() {
    const response = await this.client.get('/admin/stats');
    return response.data;
  }
}

export const apiClient = new APIClient();
