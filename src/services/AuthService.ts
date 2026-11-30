import type { User } from '@/types';
import { mockUsers } from '@/data/mockData';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

const USERS_STORAGE_KEY = 'panenku_users';
const CURRENT_USER_STORAGE_KEY = 'panenku_current_user';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: 'pembeli' | 'penjual';
  phone?: string;
  location?: string;
}

export interface AuthResult {
  success: boolean;
  user?: User;
  error?: string;
}

export class AuthService {
  private initUsers(): User[] {
    try {
      const stored = localStorage.getItem(USERS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed to parse users from localStorage', e);
    }
    // Default to mock users
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(mockUsers));
    return mockUsers;
  }

  public getUsers(): User[] {
    return this.initUsers();
  }

  public getCurrentUser(): User | null {
    try {
      const stored = localStorage.getItem(CURRENT_USER_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed to parse current user from localStorage', e);
    }
    return null;
  }

  public async login(email: string, password?: string): Promise<AuthResult> {
    const trimmedEmail = email.trim().toLowerCase();

    // 1. Coba Autentikasi Resmi Supabase Auth jika password diinput & Supabase aktif
    if (isSupabaseConfigured && password) {
      try {
        const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password: password,
        });

        if (!authErr && authData.user) {
          const authUser = authData.user;
          let userRole: 'pembeli' | 'penjual' =
            (authUser.user_metadata?.role as 'pembeli' | 'penjual') || 'penjual';
          let userName: string =
            authUser.user_metadata?.name ||
            authUser.email?.split('@')[0] ||
            'Petani Panenku';
          let userPhone: string | undefined = authUser.user_metadata?.phone;
          let userLoc: string | undefined = authUser.user_metadata?.location;

          // Coba ambil atau sinkronkan dengan tabel profiles
          try {
            const { data: profData } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', authUser.id)
              .maybeSingle();

            if (profData) {
              userName = profData.name || userName;
              userRole = (profData.role as 'pembeli' | 'penjual') || userRole;
              userPhone = profData.phone || userPhone;
              userLoc = profData.location || userLoc;
            } else {
              // Jika belum ada di tabel profiles, buatkan otomatis
              await supabase.from('profiles').insert([
                {
                  id: authUser.id,
                  email: authUser.email || trimmedEmail,
                  name: userName,
                  role: userRole,
                  phone: userPhone || null,
                  location: userLoc || null,
                },
              ]);
            }
          } catch (profErr) {
            console.warn('Gagal membaca tabel profiles, menggunakan metadata akun:', profErr);
          }

          const loggedInUser: User = {
            id: authUser.id,
            name: userName,
            email: authUser.email || trimmedEmail,
            role: userRole,
            phone: userPhone,
            location: userLoc,
          };

          localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(loggedInUser));
          return { success: true, user: loggedInUser };
        }

        if (authErr && authErr.message.includes('Email not confirmed')) {
          return {
            success: false,
            error:
              'Email akun ini belum dikonfirmasi di Supabase. Silakan periksa inbox email Anda atau nonaktifkan "Confirm email" di Supabase Dashboard (Authentication -> Providers -> Email).',
          };
        }
      } catch (authException) {
        console.warn('Supabase Auth exception, mencoba metode alternatif:', authException);
      }
    }

    // 2. Cek apakah ada di tabel profiles Supabase (misal dibuat dari SQL seed / admin)
    if (isSupabaseConfigured) {
      try {
        const { data: prof, error: profErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('email', trimmedEmail)
          .maybeSingle();

        if (!profErr && prof) {
          const user: User = {
            id: prof.id,
            name: prof.name,
            email: prof.email,
            role: prof.role as 'pembeli' | 'penjual',
            phone: prof.phone || undefined,
            location: prof.location || undefined,
          };

          // Jika ada password dan user belum terdaftar di Supabase Auth, otomatis daftarkan di auth
          if (password) {
            supabase.auth
              .signUp({
                email: trimmedEmail,
                password: password,
                options: {
                  data: {
                    name: prof.name,
                    role: prof.role,
                    phone: prof.phone,
                    location: prof.location,
                  },
                },
              })
              .catch(() => {});
          }

          localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(user));
          return { success: true, user };
        }
      } catch (e) {
        console.warn('Supabase profile query failed:', e);
      }
    }

    // 3. Fallback ke akun lokal / mock
    const users = this.getUsers();
    const user = users.find((u) => u.email.toLowerCase() === trimmedEmail);

    if (user) {
      localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(user));
      return {
        success: true,
        user,
      };
    }

    return {
      success: false,
      error:
        'Akun tidak ditemukan. Silakan periksa kembali email Anda atau klik "Daftar sekarang" untuk membuat akun baru.',
    };
  }

  public async register(payload: RegisterPayload): Promise<AuthResult> {
    const trimmedEmail = payload.email.trim().toLowerCase();
    const trimmedName = payload.name.trim();

    if (!trimmedName) {
      return { success: false, error: 'Nama lengkap wajib diisi.' };
    }
    if (!trimmedEmail) {
      return { success: false, error: 'Email wajib diisi.' };
    }
    if (!payload.password || payload.password.length < 6) {
      return { success: false, error: 'Kata sandi minimal 6 karakter.' };
    }

    let userId = String(Date.now());

    // 1. Daftarkan ke Supabase Auth jika terhubung
    if (isSupabaseConfigured) {
      try {
        const { data: authData, error: authErr } = await supabase.auth.signUp({
          email: trimmedEmail,
          password: payload.password,
          options: {
            data: {
              name: trimmedName,
              role: payload.role,
              phone: payload.phone?.trim() || null,
              location: payload.location?.trim() || null,
            },
          },
        });

        if (authErr) {
          console.warn('Supabase signUp warning:', authErr.message);
          if (authErr.message.includes('User already registered')) {
            return {
              success: false,
              error: 'Email ini sudah terdaftar di Supabase. Silakan langsung masuk.',
            };
          }
        }

        if (authData?.user) {
          userId = authData.user.id;
        }

        // Simpan juga ke tabel profiles
        const { error: profErr } = await supabase.from('profiles').upsert([
          {
            id: userId,
            email: trimmedEmail,
            name: trimmedName,
            role: payload.role,
            phone: payload.phone?.trim() || null,
            location: payload.location?.trim() || null,
          },
        ]);

        if (profErr) {
          console.warn('Gagal menyimpan profil ke tabel Supabase:', profErr.message);
        }
      } catch (err) {
        console.error('Pendaftaran Supabase gagal:', err);
      }
    }

    const newUser: User = {
      id: userId,
      name: trimmedName,
      email: trimmedEmail,
      role: payload.role,
      phone: payload.phone?.trim() || undefined,
      location: payload.location?.trim() || undefined,
    };

    // Sinkronkan ke penyimpanan lokal
    const users = this.getUsers();
    const updatedUsers = [...users.filter((u) => u.email.toLowerCase() !== trimmedEmail), newUser];
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(updatedUsers));
    localStorage.setItem(CURRENT_USER_STORAGE_KEY, JSON.stringify(newUser));

    return {
      success: true,
      user: newUser,
    };
  }

  public logout(): void {
    localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
    if (isSupabaseConfigured) {
      supabase.auth.signOut().catch(() => {});
    }
  }
}

export const authService = new AuthService();
