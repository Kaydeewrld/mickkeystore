import { api } from './apiService';

// OTP Types
export interface CreateOTPRequest {
  email: string;
  otp_type: 'user_verification' | 'password_reset' | 'email_verification' | 'two_factor_auth';
}

export interface CreateOTPResponse {
  success: boolean;
  message: string;
  data: {
    _id: string;
    email: string;
    otp: string;
    otp_type: string;
    createdAt: string;
    expiresAt: string;
  };
}

export interface VerifyOTPRequest {
  id: string;
  otp: string;
}

export interface VerifyOTPResponse {
  success: boolean;
  message: string;
}

export interface OTPErrorResponse {
  success: false;
  message: string;
  error: string;
}

// OTP API Functions
export const otpApi = {
  /**
   * Create a new OTP for the given email and purpose
   */
  createOTP: async (otpData: CreateOTPRequest) => {
    return api.post<CreateOTPResponse>('/otp', otpData);
  },

  requestOTP: async (email: string) => {
    return api.post<CreateOTPResponse>('/users/request-password-reset', {identifier: email});
  },

  verifyOtpSetPassword: async (email: string, otp: string, newPassword: string) => {
    return api.post<VerifyOTPResponse>('/users/verify-otp-and-set-password', {identifier: email, otp: otp, newPassword: newPassword});
  },

  /**
   * Verify an OTP using the OTP ID and code
   */
  verifyOTP: async (verifyData: VerifyOTPRequest) => {
    return api.post<VerifyOTPResponse>('/otp/verify', verifyData);
  },

  /**
   * Convenience method for password reset flow
   */
  createPasswordResetOTP: async (email: string) => {
    return otpApi.createOTP({
      email,
      otp_type: 'password_reset'
    });
  },

  /**
   * Convenience method for user verification flow
   */
  createUserVerificationOTP: async (email: string) => {
    return otpApi.createOTP({
      email,
      otp_type: 'user_verification'
    });
  },

  /**
   * Convenience method for email verification flow
   */
  createEmailVerificationOTP: async (email: string) => {
    return otpApi.createOTP({
      email,
      otp_type: 'email_verification'
    });
  },

  /**
   * Convenience method for two-factor authentication
   */
  createTwoFactorOTP: async (email: string) => {
    return otpApi.createOTP({
      email,
      otp_type: 'two_factor_auth'
    });
  }
};

export default otpApi;
