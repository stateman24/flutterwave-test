import { createCustomer } from './create-customer';

createCustomer()
  .then(() => {
    console.log('\n✓ Test completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n✗ Test failed');
    process.exit(1);
  });
