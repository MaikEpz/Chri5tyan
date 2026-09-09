export class AuthApiGateway {
  constructor({ apiClient }) { this.apiClient = apiClient; }
  login(credentials) { return this.apiClient.request("/api/v1/auth/login", { method: "POST", body: credentials }); }
  register(account) { return this.apiClient.request("/api/v1/auth/register", { method: "POST", body: account }); }
  verifyEmail(email, code) { return this.apiClient.request("/api/v1/auth/verify-email", { method: "POST", body: { email, code } }); }
  resendVerification(email) { return this.apiClient.request("/api/v1/auth/resend-verification", { method: "POST", body: { email } }); }
  forgotPassword(email) { return this.apiClient.request("/api/v1/auth/forgot-password", { method: "POST", body: { email } }); }
  resetPassword(token, newPassword) { return this.apiClient.request("/api/v1/auth/reset-password", { method: "POST", body: { token, newPassword } }); }
  logout() { return this.apiClient.request("/api/v1/auth/logout", { method: "POST", authenticated: true }); }
  me() { return this.apiClient.request("/api/v1/auth/me", { authenticated: true }); }
  getLegalDocuments(signal) { return this.apiClient.request("/api/v1/auth/legal-documents", { signal }); }
}
