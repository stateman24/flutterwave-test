import flutterwave from '@api/flutterwavedoc';
import type { PaymentMethodsPostBodyParam } from '@api/flutterwavedoc/types';
import dotenv from 'dotenv';
import { fetchAuthToken } from './fetch_auth_token';
import { encryptCardData } from './encrypt-card-data';
import fs from 'fs';
import path from 'path';

// Load environment variables
dotenv.config();

// Path to customer IDs and payment methods files
const CUSTOMER_IDS_FILE = path.join(__dirname, '../customer-ids.json');
const PAYMENT_METHODS_FILE = path.join(__dirname, '../payment-methods.json');

interface CustomerData {
  id: string;
  email: string;
  createdAt: string;
}

interface PaymentMethodData {
  id: string;
  customerId: string;
  last4digits: string;
  first6digits: string;
  cardNetwork: string;
  createdAt: string;
}

/**
 * Reads customer IDs from JSON file
 */
function getCustomers(): CustomerData[] {
  try {
    if (!fs.existsSync(CUSTOMER_IDS_FILE)) {
      console.error(`✗ Customer IDs file not found: ${CUSTOMER_IDS_FILE}`);
      return [];
    }
    const fileContent = fs.readFileSync(CUSTOMER_IDS_FILE, 'utf-8');
    return JSON.parse(fileContent);
  } catch (error: any) {
    console.error('✗ Error reading customer IDs:', error.message);
    return [];
  }
}

/**
 * Saves payment method data to JSON file
 */
function savePaymentMethod(paymentMethodData: PaymentMethodData) {
  try {
    let paymentMethods: PaymentMethodData[] = [];
    
    // Read existing file if it exists
    if (fs.existsSync(PAYMENT_METHODS_FILE)) {
      const fileContent = fs.readFileSync(PAYMENT_METHODS_FILE, 'utf-8');
      paymentMethods = JSON.parse(fileContent);
    }
    
    // Add new payment method
    paymentMethods.push(paymentMethodData);
    
    // Write back to file
    fs.writeFileSync(PAYMENT_METHODS_FILE, JSON.stringify(paymentMethods, null, 2));
    console.log(`\n✓ Payment method saved to ${PAYMENT_METHODS_FILE}`);
  } catch (error: any) {
    console.error('\n✗ Error saving payment method:', error.message);
  }
}

async function createCardPaymentMethod() {
  // Fetch and set auth token
  const token = await fetchAuthToken();
  flutterwave.auth(token);
  
  // Get customers
  const customers = getCustomers();
  if (customers.length === 0) {
    console.error('✗ No customers found. Please create a customer first.');
    return;
  }
  
  // Use the first customer
  const customer = customers[2];
  console.log(`Using customer: ${customer.id} (${customer.email})`);

  try {
    // Plain card data
    const cardNumber = '5531886652142950'; // Test card number
    const expiryMonth = '09';
    const expiryYear = '32';
    const cvv = '564';
    
    // Encrypt card data
    console.log('\nEncrypting card data...');
    const encryptedCard = await encryptCardData(cardNumber, expiryMonth, expiryYear, cvv);
    console.log('✓ Card data encrypted successfully');
    
    // Card payment method data with encrypted fields
    const paymentMethodData: PaymentMethodsPostBodyParam = {
      type: 'card',
      customer_id: customer.id,
      card: {
        nonce: encryptedCard.nonce,
        encrypted_card_number: encryptedCard.encrypted_card_number,
        encrypted_expiry_month: encryptedCard.encrypted_expiry_month,
        encrypted_expiry_year: encryptedCard.encrypted_expiry_year,
        encrypted_cvv: encryptedCard.encrypted_cvv,
        holder_name: 'John Doe',
        cof: { enabled: true},
        billing_address: {
          line1: '123 Main Street',
          line2: 'Apt 4B',
          city: 'San Francisco',
          state: 'CA',
          postal_code: '94102',
          country: 'US'
        }
      }
    };

    console.log('\nCreating card payment method...');
    
    // Generate unique idempotency key
    const idempotencyKey = `pm-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    // Create payment method with trace ID and idempotency key for debugging
    const response = await flutterwave.payment_methods_post(
      paymentMethodData,
      { 
        "X-Trace-Id": `create-payment-method-${Date.now()}`,
        "X-Idempotency-Key": idempotencyKey
      }
    );

    console.log('\n✓ Payment method created successfully!');
    console.log('Status:', response.status);
    console.log('Response:', JSON.stringify(response.data, null, 2));

    // Extract and save payment method details
    if (response.data && (response.data as any).data?.id) {
      const responseData = (response.data as any).data;
      const paymentMethod: PaymentMethodData = {
        id: responseData.id,
        customerId: customer.id,
        last4digits: responseData.card?.last4 || '',
        first6digits: responseData.card?.first6 || '',
        cardNetwork: responseData.card?.network || '',
        createdAt: new Date().toISOString()
      };
      
      savePaymentMethod(paymentMethod);
      
      console.log('\n📋 Payment Method Details:');
      console.log(`  ID: ${paymentMethod.id}`);
      console.log(`  Customer ID: ${paymentMethod.customerId}`);
      console.log(`  First 6 Digits: ${paymentMethod.first6digits}`);
      console.log(`  Last 4 Digits: ${paymentMethod.last4digits}`);
      console.log(`  Card Network: ${paymentMethod.cardNetwork}`);
    }

    return response.data;
  } catch (error: any) {
    console.error('\n✗ Error creating payment method:');
    console.error('Status:', error.status);
    console.error('Error:', JSON.stringify(error.data, null, 2));
    throw error;
  }
}

// Run the test
createCardPaymentMethod()
  .then(() => {
    console.log('\n✓ Test completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n✗ Test failed');
    process.exit(1);
  });
