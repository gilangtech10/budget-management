/**
 * Mode demo (DEMO_MODE=true): tanpa database eksternal dan tanpa login.
 * Data dummy disimpan di memori server, jadi perubahan hilang saat server
 * dimulai ulang. Jangan dipakai untuk data asli.
 */
export const DEMO_MODE = process.env.DEMO_MODE === "true"
