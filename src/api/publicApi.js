import { request } from './client';

export const publicApi = {
  getServices: (category) => request(`/services${category ? `?category=${encodeURIComponent(category)}` : ''}`),
  getProjects: () => request('/projects'),
  getReviews: () => request('/reviews'),
  createServiceRequest: (payload) => request('/service-requests', { method: 'POST', body: JSON.stringify(payload) }),
  getRequestHistory: (email) => request(`/service-requests?email=${encodeURIComponent(email)}`),
  getRequest: (requestNumber) => request(`/service-requests/${encodeURIComponent(requestNumber)}`),
  sendRequestOtp: (requestNumber) => request(`/service-requests/${encodeURIComponent(requestNumber)}/otp/send`, { method: 'POST' }),
  sendTrackOtp: (requestNumber, email) => request(`/service-requests/${encodeURIComponent(requestNumber)}/track/otp/send`, { method: 'POST', body: JSON.stringify({ email }) }),
  verifyTrackOtp: (requestNumber, email, otp) => request(`/service-requests/${encodeURIComponent(requestNumber)}/track/otp/verify`, { method: 'POST', body: JSON.stringify({ email, otp }) }),
  verifyRequestOtp: (requestNumber, email, otp) => request(`/service-requests/${encodeURIComponent(requestNumber)}/otp/verify`, { method: 'POST', body: JSON.stringify({ email, otp }) }),
  sendReviewOtp: (requestNumber, email) => request('/reviews/otp', { method: 'POST', body: JSON.stringify({ requestNumber, email }) }),
  createReview: (payload) => request('/reviews', { method: 'POST', body: JSON.stringify(payload) }),
  acceptQuotation: (quotationNumber) => request(`/quotations/${encodeURIComponent(quotationNumber)}/accept`, { method: 'POST' }),
  rejectQuotation: (quotationNumber) => request(`/quotations/${encodeURIComponent(quotationNumber)}/reject`, { method: 'POST' }),
};
