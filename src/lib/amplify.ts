import { Amplify } from 'aws-amplify';

let isConfigured = false;

export function configureAmplify() {
  // Prevent double configuration
  if (isConfigured) {
    return;
  }

  // Get configuration from environment variables
  const region = process.env.NEXT_PUBLIC_AWS_REGION;
  const userPoolId = process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID;
  const clientId = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID;

  if (!region || !userPoolId || !clientId) {
    console.error('Missing required AWS Amplify configuration:', {
      region,
      userPoolId: userPoolId ? 'set' : 'missing',
      clientId: clientId ? 'set' : 'missing'
    });
    throw new Error('AWS Amplify is not properly configured. Please check your environment variables.');
  }

  // Configure Amplify
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId,
        userPoolClientId: clientId
      }
    }
  });

  isConfigured = true;
  console.log('AWS Amplify configured successfully');
}
