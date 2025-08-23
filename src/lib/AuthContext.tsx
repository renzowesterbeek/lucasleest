'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { Amplify } from 'aws-amplify';
import { 
  signOut, 
  fetchUserAttributes, 
  getCurrentUser,
  signIn,
  signUp,
  confirmSignUp,
  resetPassword,
  confirmResetPassword,
  type SignUpInput,
  type SignInInput
} from 'aws-amplify/auth';


// Define user interface
interface User {
  username: string;
  email?: string;
  groups?: string[];
  permissions?: string[];
  attributes?: Record<string, string>;
}

// Define Auth Context interface
interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
  login: (username: string, password: string) => Promise<unknown>;
  register: (username: string, password: string, email: string) => Promise<unknown>;
  confirmRegistration: (username: string, code: string) => Promise<unknown>;
  logout: () => Promise<void>;
  forgotPassword: (username: string) => Promise<unknown>;
  confirmPassword: (username: string, code: string, newPassword: string) => Promise<unknown>;
  isAdmin: boolean;
  configError: string | null;
}

// Create the Auth Context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Auth Provider Props
interface AuthProviderProps {
  children: ReactNode;
}

// Auth Provider Component
export function AuthProvider({ children }: AuthProviderProps) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [user, setUser] = useState<User | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  
  // Configuration values
  const region = process.env.NEXT_PUBLIC_AWS_REGION || 'eu-west-1';
  const userPoolId = process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID || '';
  const clientId = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || '';

  // Compute isAdmin from user groups
  const isAdmin = isAuthenticated; // All authenticated users are admins

  // Function to check current auth state using Amplify
  const checkAuthState = useCallback(async () => {
    try {
      setIsLoading(true);
      
      if (configError) {
        setIsLoading(false);
        return;
      }
      
      // Check if user is authenticated using Amplify
      try {
        const currentUser = await getCurrentUser();
        const attributes = await fetchUserAttributes();

        // Set user as authenticated (all users are admins)
        setUser({
          username: currentUser.username,
          email: attributes.email,
          groups: ['Users'], // Default group for all users
          permissions: ['read', 'write'], // Basic permissions for all users
          attributes: attributes as unknown as Record<string, string>
        });
        setIsAuthenticated(true);
      } catch (error) {
        console.log('Not authenticated:', error);
        setUser(null);
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error('Auth check error:', error);
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  }, [configError]);

  // Initialize Amplify on component mount
  useEffect(() => {
    try {
      if (!userPoolId || !clientId) {
        setConfigError('AWS Cognito is not properly configured. Please check your environment variables.');
        setIsLoading(false);
        return;
      }

      // Log configuration for debugging
      console.log('Cognito configuration:', {
        region,
        userPoolId,
        clientId
      });

      // Configure Amplify
      Amplify.configure({
        Auth: {
          Cognito: {
            userPoolId,
            userPoolClientId: clientId
          }
        }
      });
      console.log('Amplify configured');
      
      // Check auth state after configuration
      checkAuthState();
    } catch (error) {
      console.error('Error configuring auth services:', error);
      setConfigError('Failed to initialize authentication services.');
      setIsLoading(false);
    }
  }, [region, userPoolId, clientId, checkAuthState]);

  // Login function using Amplify
  const login = async (username: string, password: string) => {
    setIsLoading(true);
    setConfigError(null);
    
    try {
      console.log('Attempting login for:', username);
      
      const signInInput: SignInInput = {
        username,
        password,
      };
      
      const result = await signIn(signInInput);
      console.log('Sign in result:', result);
      
      if (result.isSignedIn) {
        console.log('User signed in successfully, checking auth state...');
        // Wait a bit for Amplify to update its internal state
        await new Promise(resolve => setTimeout(resolve, 1000));
        // Check auth state after successful login
        await checkAuthState();
        console.log('Auth state updated after login');
      }
      
      return result;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Register function using Amplify
  const register = async (username: string, password: string, email: string) => {
    try {
      const signUpInput: SignUpInput = {
        username,
        password,
        options: {
          userAttributes: {
            email
          }
        }
      };
      
      const result = await signUp(signUpInput);
      return result;
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  };

  // Confirm registration function using Amplify
  const confirmRegistration = async (username: string, code: string) => {
    try {
      const result = await confirmSignUp({
        username,
        confirmationCode: code
      });
      return result;
    } catch (error) {
      console.error('Confirm registration error:', error);
      throw error;
    }
  };

  // Logout function using Amplify
  const logout = async () => {
    setIsLoading(true);
    
    try {
      await signOut();
      setUser(null);
      setIsAuthenticated(false);
      
      // Call API logout to clear cookies (noop now but safe)
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Forgot Password function using Amplify
  const forgotPassword = async (username: string) => {
    try {
      const result = await resetPassword({ username });
      return result;
    } catch (error) {
      console.error('Forgot password error:', error);
      throw error;
    }
  };

  // Confirm Password Reset function using Amplify
  const confirmPassword = async (username: string, code: string, newPassword: string) => {
    try {
      const result = await confirmResetPassword({
        username,
        confirmationCode: code,
        newPassword
      });
      return result;
    } catch (error) {
      console.error('Confirm password reset error:', error);
      throw error;
    }
  };

  const contextValue: AuthContextType = {
    isAuthenticated,
    isLoading,
    user,
    login,
    register,
    confirmRegistration,
    logout,
    forgotPassword,
    confirmPassword,
    isAdmin,
    configError
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook to use Auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}; 