export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-z0-9_]{3,24}$/;

export function normalizeUsername(input: string): string {
  return input.trim().toLowerCase().replace(/^@+/, '');
}

export function validateLoginForm(email: string, password: string): ValidationResult {
  const errors: Record<string, string> = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = 'Alamat email wajib diisi.';
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Format alamat email tidak valid.';
  }

  if (!password) {
    errors.password = 'Kata sandi wajib diisi.';
  } else if (password.length < 6) {
    errors.password = 'Kata sandi minimal 6 karakter.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateRegisterForm(
  input: {
    displayName: string;
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
  },
  existingUsernames: string[],
  existingEmails: string[]
): ValidationResult {
  const errors: Record<string, string> = {};
  const displayName = input.displayName.trim();
  const username = normalizeUsername(input.username);
  const email = input.email.trim().toLowerCase();

  if (!displayName) {
    errors.displayName = 'Nama tampilan wajib diisi.';
  } else if (displayName.length < 2 || displayName.length > 50) {
    errors.displayName = 'Nama tampilan harus antara 2 hingga 50 karakter.';
  }

  if (!username) {
    errors.username = 'Username wajib diisi.';
  } else if (!USERNAME_REGEX.test(username)) {
    errors.username =
      'Username hanya boleh huruf kecil, angka, atau garis bawah (3–24 karakter).';
  } else if (existingUsernames.map((u) => u.toLowerCase()).includes(username)) {
    errors.username = 'Username sudah digunakan. Pilih username lain.';
  }

  if (!email) {
    errors.email = 'Alamat email wajib diisi.';
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Format alamat email tidak valid.';
  } else if (existingEmails.map((e) => e.toLowerCase()).includes(email)) {
    errors.email = 'Email ini sudah terdaftar pada sesi simulasi.';
  }

  if (!input.password) {
    errors.password = 'Kata sandi wajib diisi.';
  } else if (input.password.length < 8) {
    errors.password = 'Kata sandi minimal 8 karakter.';
  }

  if (!input.confirmPassword) {
    errors.confirmPassword = 'Konfirmasi kata sandi wajib diisi.';
  } else if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Konfirmasi kata sandi tidak cocok.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateForgotPasswordEmail(email: string): ValidationResult {
  const errors: Record<string, string> = {};
  const trimmed = email.trim();
  if (!trimmed) {
    errors.email = 'Masukkan alamat email akun Anda.';
  } else if (!EMAIL_REGEX.test(trimmed)) {
    errors.email = 'Format alamat email tidak valid.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateReportInput(input: {
  locationName: string;
  areaTag: string;
  content: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.locationName.trim()) {
    errors.locationName = 'Nama ruas jalan atau titik lokasi wajib diisi.';
  } else if (input.locationName.trim().length < 4) {
    errors.locationName = 'Tuliskan nama lokasi yang lebih spesifik (minimal 4 karakter).';
  } else if (input.locationName.trim().length > 100) {
    errors.locationName = 'Nama lokasi maksimal 100 karakter.';
  }

  if (!input.areaTag.trim()) {
    errors.areaTag = 'Pilih kawasan Jakarta yang paling relevan.';
  }

  const content = input.content.trim();
  if (!content) {
    errors.content = 'Isi laporan kondisi lapangan wajib diisi.';
  } else if (content.length < 20) {
    errors.content = 'Tuliskan detail kondisi minimal 20 karakter agar bermanfaat bagi warga.';
  } else if (content.length > 500) {
    errors.content = 'Isi laporan maksimal 500 karakter.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateProfileUpdate(input: {
  displayName: string;
  bio: string;
  city: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.displayName.trim() || input.displayName.trim().length < 2) {
    errors.displayName = 'Nama tampilan minimal 2 karakter.';
  } else if (input.displayName.trim().length > 50) {
    errors.displayName = 'Nama tampilan maksimal 50 karakter.';
  }

  if (input.bio.trim().length > 180) {
    errors.bio = 'Bio singkat maksimal 180 karakter.';
  }

  if (!input.city.trim()) {
    errors.city = 'Domisili kota wajib diisi.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
