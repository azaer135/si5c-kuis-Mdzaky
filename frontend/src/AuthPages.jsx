import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';

async function readResponse(response) {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Respons server bukan JSON (HTTP ${response.status}). Pastikan backend berjalan.`);
  }
  return response.json();
}

function AuthLayout({ eyebrow, title, description, children }) {
  return (
    <main className="auth-page">
      <section className="auth-shell">
        <aside className="auth-intro">
          <Link className="auth-brand" to="/login" aria-label="UKM Campus">
            <span className="auth-brand-mark">UK</span>
            <span>UKM Campus</span>
          </Link>
          <div className="auth-intro-copy">
            <span className="auth-kicker">PORTAL MAHASISWA</span>
            <h1>Temukan ruang untuk tumbuh dan berkarya.</h1>
            <p>Masuk ke komunitas kampus, ikuti kegiatan yang kamu suka, dan mulai pengalaman barumu.</p>
          </div>
          <div className="auth-decoration" aria-hidden="true"><span>U</span><span>K</span><span>M</span></div>
        </aside>
        <section className="auth-content">
          <div className="auth-card">
            <span className="auth-kicker">{eyebrow}</span>
            <h2>{title}</h2>
            <p className="auth-description">{description}</p>
            {children}
          </div>
          <p className="auth-footer">© UKM Campus · Portal organisasi mahasiswa</p>
        </section>
      </section>
    </main>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [nama, setNama] = useState('');
  const [kelas, setKelas] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registeredUser, setRegisteredUser] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama: nama.trim(), kelas: kelas.trim() }),
      });
      const result = await readResponse(response);
      if (!response.ok) throw new Error(result.message || 'Pendaftaran gagal');
      setRegisteredUser(result.data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  if (registeredUser) {
    return (
      <AuthLayout eyebrow="PENDAFTARAN BERHASIL" title="Akunmu siap digunakan" description="Simpan ID berikut. ID ini diperlukan setiap kali kamu login.">
        <div className="generated-id">
          <span>ID PENGGUNA</span>
          <strong>{registeredUser.id}</strong>
          <small>{registeredUser.nama} · Kelas {registeredUser.kelas}</small>
        </div>
        <Link className="auth-submit auth-link-button" to={`/login?id=${encodeURIComponent(registeredUser.id)}`}>Lanjut ke login</Link>
        <p className="auth-switch">Sudah punya akun? <Link to={`/login?id=${encodeURIComponent(registeredUser.id)}`}>Login sekarang</Link></p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout eyebrow="BUAT AKUN BARU" title="Daftar pengguna" description="Isi nama dan kelas untuk mendapatkan ID pengguna unik.">
      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="register-name">Nama lengkap</label>
        <input id="register-name" autoComplete="name" maxLength="100" required value={nama} onChange={(event) => setNama(event.target.value)} placeholder="Contoh: Nadia Putri" />
        <label htmlFor="register-class">Kelas</label>
        <input id="register-class" maxLength="40" required value={kelas} onChange={(event) => setKelas(event.target.value)} placeholder="Contoh: 2A / XII IPA 1" />
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Mendaftarkan...' : 'Daftar dan buat ID'}</button>
      </form>
      <p className="auth-switch">Sudah punya ID? <Link to="/login">Login di sini</Link></p>
      <button className="auth-back" type="button" onClick={() => navigate('/login')}>Kembali ke login</button>
    </AuthLayout>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [id, setId] = useState(searchParams.get('id') || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id.trim().toUpperCase() }),
      });
      const result = await readResponse(response);
      if (!response.ok) throw new Error(result.message || 'Login gagal');
      localStorage.setItem('studentUser', JSON.stringify(result.data));
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout eyebrow="SELAMAT DATANG KEMBALI" title="Login pengguna" description="Masukkan ID unik yang kamu dapatkan saat mendaftar.">
      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="login-id">ID pengguna</label>
        <input id="login-id" autoComplete="username" autoCapitalize="characters" required value={id} onChange={(event) => setId(event.target.value.toUpperCase())} placeholder="Contoh: MHS-A1B2C3D4" />
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Memeriksa ID...' : 'Login'}</button>
      </form>
      <p className="auth-switch">Belum memiliki ID? <Link to="/register">Daftar akun baru</Link></p>
    </AuthLayout>
  );
}

export function RequireLogin({ children }) {
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('studentUser') || 'null');
  } catch {
    localStorage.removeItem('studentUser');
  }
  return user?.id ? children : <Navigate to="/login" replace />;
}
