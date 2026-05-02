import axios from 'axios';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

interface TokenResponse {
  access_token: string;
  expires_in: number;
  refresh_expires_in: number;
  token_type: string;
  [key: string]: any;
}

/**
 * Fetches an authentication token from Flutterwave IDP
 * @returns Promise with the access token string
 */
export async function fetchAuthToken(): Promise<string> {
  try {
    const response = await axios.post<TokenResponse>(
      'https://idp.flutterwave.com/realms/flutterwave/protocol/openid-connect/token',
      new URLSearchParams({
        client_id: process.env.FLW_CLIENT_ID!,
        client_secret: process.env.FLW_CLIENT_SECRET!,
        grant_type: 'client_credentials'
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );

    return response.data.access_token;
  } catch (error: any) {
    console.error('Error fetching auth token:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
    throw error;
  }
}

// Example usage if run directly
if (require.main === module) {
  fetchAuthToken()
    .then((token) => {
      console.log('✓ Successfully fetched auth token:');
      console.log(token);
    })
    .catch(() => {
      console.error('✗ Failed to fetch auth token');
      process.exit(1);
    });
}
