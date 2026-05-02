import flutterwave from '@api/flutterwavedoc';
import type { CustomersCreateBodyParam } from '@api/flutterwavedoc/types';
import dotenv from 'dotenv';
import { fetchAuthToken } from './fetch_auth_token';
import fs from 'fs';
import path from 'path';

// Load environment variables
dotenv.config();

// Path to store customer IDs
const CUSTOMER_IDS_FILE = path.join(__dirname, '../customer-ids.json');
console.log(`Customer IDs will be stored in: ${CUSTOMER_IDS_FILE}`);
/**
 * Saves customer ID to JSON file
 */
function saveCustomerId(customerId: string, email: string) {
  try {
    let customerIds: Array<{ id: string; email: string; createdAt: string }> = [];
    
    // Read existing file if it exists
    if (fs.existsSync(CUSTOMER_IDS_FILE)) {
      const fileContent = fs.readFileSync(CUSTOMER_IDS_FILE, 'utf-8');
      customerIds = JSON.parse(fileContent);
    }
    
    // Add new customer ID
    customerIds.push({
      id: customerId,
      email: email,
      createdAt: new Date().toISOString()
    });
    
    // Write back to file
    fs.writeFileSync(CUSTOMER_IDS_FILE, JSON.stringify(customerIds, null, 2));
    console.log(`\n✓ Customer ID saved to ${CUSTOMER_IDS_FILE}`);
  } catch (error: any) {
    console.error('\n✗ Error saving customer ID:', error.message);
  }
}


export async function createCustomer() {
  // Fetch and set auth token
  const token = await fetchAuthToken();
  flutterwave.auth(token);
  

  try {
    // Customer data
    const customerData: CustomersCreateBodyParam = {
      email: "danielajibewa@gmail.com",
      name: {
        first: "Daniel",
        last: "Ajibewa"
      },
      phone_number: "+1234567890"
    };

    console.log('Creating customer...');
    console.log('Customer data:', JSON.stringify(customerData, null, 2));

    // Create customer with trace ID for debugging
    const response = await flutterwave.customers_create(
      customerData,
      { "X-Trace-Id": `create-customer-${Date.now()}` }
    );

    console.log('\n✓ Customer created successfully!');
    console.log('Status:', response.status);
    console.log('Response:', JSON.stringify(response.data, null, 2));

    // Save customer ID to JSON file
    if (response.data && response.data.id) {
      saveCustomerId(response.data.id as string, customerData.email);
    }

    return response.data;
  } catch (error: any) {
    console.error('\n✗ Error creating customer:');
    console.error('Status:', error.status);
    console.error('Error:', JSON.stringify(error.data, null, 2));
    throw error;
  }
}

// You can import and run `createCustomer` from another script, or
// uncomment the block below to run directly.
// createCustomer()
//   .then(() => {
//     console.log('\n✓ Test completed successfully');
//     process.exit(0);
//   })
//   .catch((error) => {
//     console.error('\n✗ Test failed');
//     process.exit(1);
//   });
