import flutterwave from '@api/flutterwavedoc';
import type { ChargesPostBodyParam } from '@api/flutterwavedoc/types';
import dotenv from 'dotenv';
import { fetchAuthToken } from './fetch_auth_token';
import fs from 'fs';
import path from 'path';

// Load environment variables
dotenv.config();

// Path to payment methods and charges files
const PAYMENT_METHODS_FILE = path.join(__dirname, '../payment-methods.json');
const CHARGES_FILE = path.join(__dirname, '../charges.json');

interface PaymentMethodData {
  id: string;
  customerId: string;
  last4digits: string;
  first6digits: string;
  cardNetwork: string;
  createdAt: string;
}

interface ChargeData {
  id: string;
  amount: number;
  currency: string;
  status: string;
  customerId: string;
  paymentMethodId: string;
  reference: string;
  createdAt: string;
}

/**
 * Reads payment methods from JSON file
 */
function getPaymentMethods(): PaymentMethodData[] {
  try {
    if (!fs.existsSync(PAYMENT_METHODS_FILE)) {
      console.error(`✗ Payment methods file not found: ${PAYMENT_METHODS_FILE}`);
      return [];
    }
    const fileContent = fs.readFileSync(PAYMENT_METHODS_FILE, 'utf-8');
    return JSON.parse(fileContent);
  } catch (error: any) {
    console.error('✗ Error reading payment methods:', error.message);
    return [];
  }
}

/**
 * Saves charge data to JSON file
 */
function saveCharge(chargeData: ChargeData) {
  try {
    let charges: ChargeData[] = [];
    
    // Read existing file if it exists
    if (fs.existsSync(CHARGES_FILE)) {
      const fileContent = fs.readFileSync(CHARGES_FILE, 'utf-8');
      charges = JSON.parse(fileContent);
    }
    
    // Add new charge
    charges.push(chargeData);
    
    // Write back to file
    fs.writeFileSync(CHARGES_FILE, JSON.stringify(charges, null, 2));
    console.log(`\n✓ Charge saved to ${CHARGES_FILE}`);
  } catch (error: any) {
    console.error('\n✗ Error saving charge:', error.message);
  }
}

async function createCharge() {
  // Fetch and set auth token
  const token = await fetchAuthToken();
  flutterwave.auth(token);
  
  // Get payment methods
  const paymentMethods = getPaymentMethods();
  if (paymentMethods.length === 0) {
    console.error('✗ No payment methods found. Please create a payment method first.');
    return;
  }
  
  // Use the first payment method
  const paymentMethod = paymentMethods[2];
  console.log(`Using payment method: ${paymentMethod.id}`);
  console.log(`Customer ID: ${paymentMethod.customerId}`);
  console.log(`Card: ${paymentMethod.cardNetwork} **** ${paymentMethod.last4digits}\n`);

  try {
    // Generate unique reference
    const reference = `charge-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    
    // Charge data
    const chargeData: ChargesPostBodyParam = {
      amount: 100,
      customer_id: paymentMethod.customerId,
      currency: 'USD',
      payment_method_id: paymentMethod.id,
      recurring: true,
      reference: reference,
      description: 'Test charge via Flutterwave SDK'
    };

    console.log('Creating charge...');
    console.log('Amount: $10.00 USD');
    console.log('Reference:', reference);

    // Generate unique idempotency key
    const idempotencyKey = `charge-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    // Create charge with trace ID and idempotency key
    const response = await flutterwave.charges_post(
      chargeData,
      { 
        "X-Trace-Id": `create-charge-${Date.now()}`,
        "X-Idempotency-Key": idempotencyKey
      }
    );

    console.log('\n✓ Charge created successfully!');
    console.log('Status:', response.status);
    console.log('Response:', JSON.stringify(response.data, null, 2));

    // Extract and save charge details
    if (response.data && (response.data as any).data?.id) {
      const responseData = (response.data as any).data;
      const charge: ChargeData = {
        id: responseData.id,
        amount: responseData.amount?.value || 0,
        currency: responseData.amount?.currency || 'USD',
        status: responseData.status || 'unknown',
        customerId: paymentMethod.customerId,
        paymentMethodId: paymentMethod.id,
        reference: reference,
        createdAt: new Date().toISOString()
      };
      
      saveCharge(charge);
      
      console.log('\n📋 Charge Details:');
      console.log(`  ID: ${charge.id}`);
      console.log(`  Amount: ${charge.currency} ${(charge.amount / 100).toFixed(2)}`);
      console.log(`  Status: ${charge.status}`);
      console.log(`  Customer ID: ${charge.customerId}`);
      console.log(`  Payment Method ID: ${charge.paymentMethodId}`);
      console.log(`  Reference: ${charge.reference}`);
    }

    return response.data;
  } catch (error: any) {
    console.error('\n✗ Error creating charge:');
    console.error('Status:', error.status);
    console.error('Error:', JSON.stringify(error.data, null, 2));
    throw error;
  }
}

// Run the test
createCharge()
  .then(() => {
    console.log('\n✓ Test completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n✗ Test failed');
    process.exit(1);
  });
