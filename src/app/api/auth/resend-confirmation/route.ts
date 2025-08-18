import { NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/rateLimit';
import { cognitoConfig } from '@/config/cognito-config';
import { 
  CognitoIdentityProviderClient, 
  ResendConfirmationCodeCommand 
} from "@aws-sdk/client-cognito-identity-provider";

export async function POST(request: Request) {
  try {
    // Get client IP for rate limiting
    const forwardedFor = request.headers.get('x-forwarded-for');
    const ip = forwardedFor ? forwardedFor.split(',')[0] : 'unknown';
    
    // Check rate limit before processing resend confirmation
    const rateLimitInfo = await checkRateLimit(ip, 'resend_confirmation', 5, 60 * 60); // 5 attempts per hour
    
    if (rateLimitInfo.isBlocked) {
      return NextResponse.json(
        { 
          error: 'Too many resend attempts', 
          resetTime: rateLimitInfo.resetTime,
          remainingAttempts: 0
        },
        { status: 429 }
      );
    }
    
    const { username } = await request.json();
    
    // Validate inputs
    if (!username) {
      return NextResponse.json(
        { error: 'Username is required' },
        { status: 400 }
      );
    }
    
    // Create Cognito Identity Provider client
    const client = new CognitoIdentityProviderClient({ 
      region: cognitoConfig.region 
    });
    
    // Create the command without SECRET_HASH (no client secret)
    const resendCommand = new ResendConfirmationCodeCommand({
      ClientId: cognitoConfig.clientId,
      Username: username
    });
    
    // Send the command
    await client.send(resendCommand);
    
    return NextResponse.json({ 
      success: true, 
      message: 'Confirmation code resent successfully' 
    });
  } catch (error: unknown) {
    console.error('Resend confirmation error:', error);
    
    // Return appropriate error based on error name
    if (error instanceof Error) {
      if (error.name === 'UserNotFoundException') {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
        );
      }
      
      if (error.name === 'InvalidParameterException') {
        return NextResponse.json(
          { error: 'Invalid username format' },
          { status: 400 }
        );
      }
      
      return NextResponse.json(
        { error: error.message || 'Failed to resend confirmation code. Please try again later.' },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to resend confirmation code. Please try again later.' },
      { status: 500 }
    );
  }
} 