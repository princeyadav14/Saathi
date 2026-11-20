import { defineConfig } from 'vitest/config'

// Tests read times in IST, the time zone the app assumes its users are in.
process.env.TZ = 'Asia/Kolkata'

export default defineConfig({
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'node',
  },
})
