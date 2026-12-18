import { defineConfig } from '@neon/config/v1';

export default defineConfig({
  // Managed Better Auth stores users and sessions in the same branch as Parkly.
  auth: true,
});
